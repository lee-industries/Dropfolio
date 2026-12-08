/**
 * Dropfolio's storage, in the database it shares with Cardfolio.
 *
 *   drops        a curated set and its terms (set price, mystery price, sale and mystery windows)
 *   drop_items   the cards in a set: a snapshot for the storefront, plus where each one stands
 *   listings     single vault cards in the shop, with the admin's own title, description and price
 *   orders       what customers owe: a set purchase, a mystery pull or a single card (pending payment until marked paid)
 *
 * Cardfolio's tables (cards, pokemon_cards, sports_cards) are read, and only a card's status / sold price / sold date
 * is ever written. Purchases and pulls are single atomic statements, so two customers can't buy the same set, card or
 * pull. Deadlines are settled lazily: whenever sets are read, any past their deadline are settled first.
 */
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { randomUUID } from 'node:crypto';
import {
  allocate, dropCopySchema, dropInputSchema, listingInputSchema, publishProblem,
  type CardSnapshot, type Drop, type DropInput, type DropItem, type Listing, type ListingInput, type ListingStatus, type Order, type OrderStatus,
} from '../drops';
import { SELECT_VAULT, snapshotFromRow, vaultCardFromRow, type VaultCard } from '../vault';

export class SetupError extends Error {}
/** A customer- or admin-facing refusal (already sold, price changed…), shown as-is. */
export class Refusal extends Error {}

type Sql = NeonQueryFunction<false, false>;
type Row = Record<string, unknown>;
let client: { sql: Sql; ready?: Promise<unknown> } | null = null;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS drops (
    id text PRIMARY KEY,
    title text NOT NULL,
    description text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'sold', 'mystery', 'closed', 'cancelled')),
    price numeric(12,2) NOT NULL,
    mystery_price numeric(12,2) NOT NULL,
    mystery_hours int NOT NULL,
    sale_starts_at timestamptz NOT NULL,
    sale_ends_at timestamptz NOT NULL,
    mystery_ends_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz,
    settled_at timestamptz
  )`,
  `CREATE TABLE IF NOT EXISTS drop_items (
    id text PRIMARY KEY,
    drop_id text NOT NULL REFERENCES drops(id) ON DELETE CASCADE,
    card_id text NOT NULL,
    card jsonb NOT NULL,
    status text NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'sealed', 'pulled', 'sold', 'returned')),
    order_id text,
    pulled_at timestamptz,
    added_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS drop_items_drop_idx ON drop_items (drop_id)`,
  // A card can be in only one set that's still running.
  `CREATE UNIQUE INDEX IF NOT EXISTS drop_items_one_active_set ON drop_items (card_id) WHERE status IN ('held', 'sealed')`,
  `CREATE TABLE IF NOT EXISTS listings (
    id text PRIMARY KEY,
    card_id text NOT NULL,
    card jsonb NOT NULL,
    title text NOT NULL,
    subtitle text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT '',
    price numeric(12,2) NOT NULL,
    compare_at_price numeric(12,2),
    featured boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'hidden' CHECK (status IN ('hidden', 'active', 'sold', 'removed')),
    order_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    sold_at timestamptz
  )`,
  // A card has at most one open listing.
  `CREATE UNIQUE INDEX IF NOT EXISTS listings_one_open ON listings (card_id) WHERE status IN ('hidden', 'active')`,
  `CREATE TABLE IF NOT EXISTS orders (
    id text PRIMARY KEY,
    kind text NOT NULL CHECK (kind IN ('set', 'mystery', 'single')),
    drop_id text REFERENCES drops(id),
    listing_id text REFERENCES listings(id),
    title text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    amount numeric(12,2) NOT NULL,
    status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'paid', 'shipped', 'cancelled')),
    cards jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  // One buyer per set and per listing, even if two requests race.
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_one_set_sale ON orders (drop_id) WHERE kind = 'set'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_one_single_sale ON orders (listing_id) WHERE kind = 'single'`,
];

function sql(): Sql {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new SetupError('The database is not connected. Set DATABASE_URL (the same one Cardfolio uses), then restart.');
  client ??= { sql: neon(url) };
  return client.sql;
}

async function ready(): Promise<Sql> {
  const q = sql();
  client!.ready ??= (async () => {
    const cols = await q.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'cards'`) as { column_name: string }[];
    if (!['kind', 'status', 'sold_price', 'sold_at'].every(c => cols.some(r => r.column_name === c))) {
      throw new SetupError('The vault tables were not found in this database. Open the Cardfolio app once (it creates them), and check DATABASE_URL matches Cardfolio\'s.');
    }
    await q.transaction(SCHEMA.map(s => q.query(s)));
  })().catch(error => { client!.ready = undefined; throw error; });
  await client!.ready;
  return q;
}

// ---------- Rows ----------

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
const json = <T>(v: unknown): T => (typeof v === 'string' ? JSON.parse(v) : v) as T;
const newId = (prefix: string, length = 8) => `${prefix}-${randomUUID().replace(/-/g, '').slice(0, length)}`;
const today = () => new Date().toISOString().slice(0, 10);

export function rowToDrop(r: Row): Drop {
  return {
    id: String(r.id), title: String(r.title), description: String(r.description ?? ''), status: r.status as Drop['status'],
    price: Number(r.price), mysteryPrice: Number(r.mystery_price), mysteryHours: Number(r.mystery_hours),
    saleStartsAt: iso(r.sale_starts_at)!, saleEndsAt: iso(r.sale_ends_at)!, mysteryEndsAt: iso(r.mystery_ends_at),
    createdAt: iso(r.created_at)!, publishedAt: iso(r.published_at), settledAt: iso(r.settled_at),
  };
}
const rowToItem = (r: Row): DropItem => ({
  id: String(r.id), dropId: String(r.drop_id), cardId: String(r.card_id), card: json<CardSnapshot>(r.card), status: r.status as DropItem['status'],
  orderId: r.order_id ? String(r.order_id) : null, pulledAt: iso(r.pulled_at),
});
const rowToListing = (r: Row): Listing => ({
  id: String(r.id), cardId: String(r.card_id), card: json<CardSnapshot>(r.card), title: String(r.title), subtitle: String(r.subtitle ?? ''),
  description: String(r.description ?? ''), price: Number(r.price), compareAtPrice: num(r.compare_at_price), featured: Boolean(r.featured),
  status: r.status as ListingStatus, createdAt: iso(r.created_at)!, updatedAt: iso(r.updated_at)!, soldAt: iso(r.sold_at),
});
const rowToOrder = (r: Row): Order => ({
  id: String(r.id), kind: r.kind as Order['kind'], dropId: r.drop_id ? String(r.drop_id) : null, listingId: r.listing_id ? String(r.listing_id) : null,
  title: String(r.title), name: String(r.name), email: String(r.email), amount: Number(r.amount), status: r.status as OrderStatus,
  createdAt: iso(r.created_at)!, cards: json<CardSnapshot[]>(r.cards) ?? [],
});

// ---------- Settlement ----------

/** Settles every set that's past a deadline (a no-op when none are). Safe to run from many requests at once. */
export async function settleDue(): Promise<void> {
  const q = await ready();
  // A set idle past both deadlines goes on sale → mystery → closed, so repeat until nothing is due.
  for (let pass = 0; pass < 3; pass++) {
    const due = await q.query(`SELECT id, status FROM drops
      WHERE (status = 'live' AND sale_ends_at <= now())
         OR (status = 'mystery' AND (mystery_ends_at <= now() OR NOT EXISTS (SELECT 1 FROM drop_items i WHERE i.drop_id = drops.id AND i.status = 'sealed')))`) as Row[];
    if (!due.length) return;
    for (const d of due) {
      if (d.status === 'live') await openMystery(q, String(d.id));
      else await closeMystery(q, String(d.id));
    }
  }
}

/** Nobody bought the set before the sale ended: every card becomes a sealed mystery pull. */
async function openMystery(q: Sql, id: string) {
  await q.query(`WITH d AS (
      UPDATE drops SET status = 'mystery', mystery_ends_at = sale_ends_at + make_interval(hours => mystery_hours), settled_at = now()
      WHERE id = $1 AND status = 'live' AND sale_ends_at <= now() RETURNING id)
    UPDATE drop_items SET status = 'sealed' FROM d WHERE drop_items.drop_id = d.id AND drop_items.status = 'held'`, [id]);
}

/** Mystery window over (or every pull taken): unpulled cards go back to standard inventory. */
async function closeMystery(q: Sql, id: string) {
  await q.transaction([
    q.query(`UPDATE cards SET status = 'Available' WHERE status IN ('Reserved', 'Listed') AND id IN (SELECT card_id FROM drop_items WHERE drop_id = $1 AND status = 'sealed')`, [id]),
    q.query(`UPDATE drop_items SET status = 'returned' WHERE drop_id = $1 AND status = 'sealed'`, [id]),
    q.query(`UPDATE drops SET status = 'closed', settled_at = now() WHERE id = $1 AND status = 'mystery'`, [id]),
  ]);
}

// ---------- Reading sets ----------

export type DropSummary = Drop & { cardCount: number; sealedCount: number; value: number; cover: CardSnapshot[] };

export async function listDrops(filter: 'public' | 'all' = 'public'): Promise<DropSummary[]> {
  await settleDue();
  const q = await ready();
  const rows = await q.query(`SELECT d.*,
      (SELECT count(*)::int FROM drop_items i WHERE i.drop_id = d.id AND i.status <> 'returned') AS card_count,
      (SELECT count(*)::int FROM drop_items i WHERE i.drop_id = d.id AND i.status = 'sealed') AS sealed_count,
      (SELECT coalesce(jsonb_agg(i.card ORDER BY i.added_at), '[]'::jsonb) FROM drop_items i WHERE i.drop_id = d.id AND i.status <> 'returned') AS cards
    FROM drops d ${filter === 'public' ? `WHERE d.status NOT IN ('draft', 'cancelled')` : ''}
    ORDER BY d.created_at DESC`) as Row[];
  return rows.map(r => {
    const cards = json<CardSnapshot[]>(r.cards) ?? [];
    return { ...rowToDrop(r), cardCount: Number(r.card_count), sealedCount: Number(r.sealed_count), value: Math.round(cards.reduce((n, c) => n + (c.value ?? 0), 0) * 100) / 100, cover: cards.slice(0, 4) };
  });
}

export type DropDetail = { drop: Drop; items: DropItem[]; buyer: string | null };

export async function getDrop(id: string, { includeDraft = false } = {}): Promise<DropDetail | null> {
  await settleDue();
  const q = await ready();
  const [[row], items, [order]] = await q.transaction([
    q.query('SELECT * FROM drops WHERE id = $1', [id]),
    q.query(`SELECT * FROM drop_items WHERE drop_id = $1 AND status <> 'returned' ORDER BY added_at, id`, [id]),
    q.query(`SELECT name FROM orders WHERE drop_id = $1 AND kind = 'set'`, [id]),
  ], { readOnly: true }) as [Row[], Row[], Row[]];
  if (!row) return null;
  const drop = rowToDrop(row);
  if (!includeDraft && (drop.status === 'draft' || drop.status === 'cancelled')) return null;
  return { drop, items: items.map(rowToItem), buyer: order ? String(order.name) : null };
}

/**
 * A photo is public only when it belongs to a card the storefront shows: in a published set (and not returned to stock
 * since), or a visible or sold listing.
 */
export async function isPublicPhoto(name: string): Promise<boolean> {
  const q = await ready();
  const rows = await q.query(`SELECT 1 FROM drop_items i JOIN drops d ON d.id = i.drop_id
      WHERE d.status NOT IN ('draft', 'cancelled') AND i.status <> 'returned' AND (i.card->>'photo' = $1 OR coalesce(i.card->'photos', '[]'::jsonb) @> to_jsonb($1::text))
    UNION ALL
    SELECT 1 FROM listings l WHERE l.status IN ('active', 'sold') AND (l.card->>'photo' = $1 OR coalesce(l.card->'photos', '[]'::jsonb) @> to_jsonb($1::text))
    LIMIT 1`, [name]);
  return rows.length > 0;
}

// ---------- Admin: raw inventory ----------

/** Every card in the vault, whatever its status, with the set or listing it's in. */
export async function vaultInventory(): Promise<VaultCard[]> {
  await settleDue();
  const q = await ready();
  const rows = await q.query(`SELECT v.*,
      (SELECT jsonb_build_object('id', d.id, 'title', d.title, 'status', d.status) FROM drop_items i JOIN drops d ON d.id = i.drop_id
        WHERE i.card_id = v.id AND i.status <> 'returned' AND d.status <> 'cancelled' ORDER BY i.added_at DESC LIMIT 1) AS in_set,
      (SELECT jsonb_build_object('id', l.id, 'title', l.title, 'price', l.price, 'status', l.status) FROM listings l
        WHERE l.card_id = v.id AND l.status <> 'removed' ORDER BY l.created_at DESC LIMIT 1) AS in_listing
    FROM (${SELECT_VAULT}) v ORDER BY v.seq DESC`) as Row[];
  return rows.map(vaultCardFromRow);
}

// ---------- Admin: curating sets ----------

const dropValues = (d: ReturnType<typeof dropInputSchema.parse>) =>
  [d.title, d.description, d.price, d.mysteryPrice, d.mysteryHours, d.saleStartsAt, d.saleEndsAt];

export async function createDrop(input: DropInput): Promise<Drop> {
  const d = dropInputSchema.parse(input);
  const q = await ready();
  const [row] = await q.query(`INSERT INTO drops (id, title, description, price, mystery_price, mystery_hours, sale_starts_at, sale_ends_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`, [newId('DRP'), ...dropValues(d)]) as Row[];
  return rowToDrop(row);
}

/** Saves a set. A draft takes every field; a published set only its title and description (its terms are locked). */
export async function updateDrop(id: string, input: unknown): Promise<Drop> {
  const q = await ready();
  const [current] = await q.query(`SELECT status FROM drops WHERE id = $1`, [id]) as Row[];
  if (!current) throw new Refusal('That set no longer exists.');
  if (current.status === 'draft') {
    const d = dropInputSchema.parse(input);
    const [row] = await q.query(`UPDATE drops SET title = $2, description = $3, price = $4, mystery_price = $5, mystery_hours = $6,
      sale_starts_at = $7, sale_ends_at = $8 WHERE id = $1 AND status = 'draft' RETURNING *`, [id, ...dropValues(d)]) as Row[];
    if (row) return rowToDrop(row);
    throw new Refusal('The set was published while you were editing. Only its title and description can change now.');
  }
  if (current.status === 'cancelled') throw new Refusal('A cancelled set can\'t be edited.');
  const c = dropCopySchema.parse(input);
  const [row] = await q.query(`UPDATE drops SET title = $2, description = $3 WHERE id = $1 RETURNING *`, [id, c.title, c.description]) as Row[];
  return rowToDrop(row);
}

/**
 * Adds vault cards to a draft set and reserves them in the vault. One statement: only cards that are still Available
 * are reserved and added, so a card can't end up in two sets or in a set and the shop.
 */
export async function addCards(dropId: string, cardIds: string[]): Promise<{ added: number; skipped: number }> {
  const q = await ready();
  const [drop] = await q.query(`SELECT status FROM drops WHERE id = $1`, [dropId]) as Row[];
  if (drop?.status !== 'draft') throw new Refusal('Cards can only be added to a draft set.');
  const ids = [...new Set(cardIds)];
  const rows = await q.query(`${SELECT_VAULT} WHERE c.id = ANY($1) AND c.status = 'Available'`, [ids]) as Row[];
  if (!rows.length) throw new Refusal('Those cards are no longer available in the vault. Refresh and try again.');
  try {
    const added = await q.query(`WITH c AS (
        UPDATE cards SET status = 'Reserved' WHERE id = ANY($2::text[]) AND status = 'Available'
          AND EXISTS (SELECT 1 FROM drops WHERE id = $1 AND status = 'draft') RETURNING id)
      INSERT INTO drop_items (id, drop_id, card_id, card)
        SELECT x.item_id, $1, x.card_id, x.card FROM unnest($3::text[], $2::text[], $4::jsonb[]) AS x(item_id, card_id, card) JOIN c ON c.id = x.card_id
      RETURNING id`, [dropId, rows.map(r => String(r.id)), rows.map(() => newId('ITM')), rows.map(r => JSON.stringify(snapshotFromRow(r)))]);
    return { added: added.length, skipped: ids.length - added.length };
  } catch (error) {
    if (/drop_items_one_active_set/.test(String(error))) throw new Refusal('One of those cards is already in another set.');
    throw error;
  }
}

/** Takes a card out of a draft set and puts it back in stock. */
export async function removeCard(dropId: string, itemId: string): Promise<void> {
  const q = await ready();
  const [item] = await q.query(`SELECT i.card_id FROM drop_items i JOIN drops d ON d.id = i.drop_id WHERE i.id = $1 AND i.drop_id = $2 AND d.status = 'draft'`, [itemId, dropId]) as Row[];
  if (!item) throw new Refusal('Cards can only be removed from a draft set.');
  await q.transaction([
    q.query(`UPDATE cards SET status = 'Available' WHERE id = $1 AND status = 'Reserved'`, [item.card_id]),
    q.query(`DELETE FROM drop_items WHERE id = $1`, [itemId]),
  ]);
}

export async function publishDrop(id: string): Promise<void> {
  const detail = await getDrop(id, { includeDraft: true });
  if (!detail || detail.drop.status !== 'draft') throw new Refusal('Only a draft set can be published.');
  const problem = publishProblem(detail.drop, detail.items.length);
  if (problem) throw new Refusal(problem);
  const q = await ready();
  await q.transaction([
    q.query(`UPDATE cards SET status = 'Listed' WHERE status = 'Reserved' AND id IN (SELECT card_id FROM drop_items WHERE drop_id = $1 AND status = 'held')`, [id]),
    q.query(`UPDATE drops SET status = 'live', published_at = now() WHERE id = $1 AND status = 'draft'`, [id]),
  ]);
}

/** Cancels a draft or an unsold live set. Its cards go back to stock. */
export async function cancelDrop(id: string): Promise<void> {
  const q = await ready();
  const rows = await q.query(`WITH d AS (
      UPDATE drops SET status = 'cancelled', settled_at = now() WHERE id = $1 AND status IN ('draft', 'live') RETURNING id),
    i AS (
      UPDATE drop_items SET status = 'returned' FROM d WHERE drop_items.drop_id = d.id AND drop_items.status = 'held' RETURNING drop_items.card_id)
    UPDATE cards SET status = 'Available' FROM i WHERE cards.id = i.card_id AND cards.status IN ('Reserved', 'Listed') RETURNING cards.id`, [id]);
  if (!rows.length) {
    const [row] = await q.query(`SELECT status FROM drops WHERE id = $1`, [id]) as Row[];
    if (row?.status !== 'cancelled') throw new Refusal('Only a draft, or a published set that hasn\'t sold, can be cancelled.');
  }
}

/** Ends a mystery window now; unpulled cards go back to stock. */
export async function endMysteryNow(id: string): Promise<void> {
  const q = await ready();
  const rows = await q.query(`UPDATE drops SET mystery_ends_at = now() WHERE id = $1 AND status = 'mystery' RETURNING id`, [id]);
  if (!rows.length) throw new Refusal('That set is not in its mystery window.');
  await closeMystery(q, id);
}

// ---------- Customers: buying sets and pulls ----------

type Buyer = { name: string; email: string };

/**
 * Buys a whole set at its flat price. One statement: the set must be on sale at the price the customer saw; it's marked
 * sold, every card is marked Sold (its share of the price split by vault value), and one order is recorded.
 */
export async function buySet(dropId: string, buyer: Buyer & { price: number }): Promise<Order> {
  const q = await ready();
  // A live set's cards and price can't change, so the split worked out here still holds when the statement runs.
  const items = (await q.query(`SELECT card_id, card FROM drop_items WHERE drop_id = $1 AND status = 'held' ORDER BY added_at, id`, [dropId]) as Row[]);
  const shares = allocate(buyer.price, items.map(i => json<CardSnapshot>(i.card).value));
  const orderId = newId('ORD', 12);
  const rows = await q.query(`WITH d AS (
      UPDATE drops SET status = 'sold', settled_at = now()
      WHERE id = $1 AND status = 'live' AND sale_starts_at <= now() AND sale_ends_at > now() AND price = $5 RETURNING id, title, price),
    items AS (
      UPDATE drop_items SET status = 'sold', order_id = $2 FROM d WHERE drop_items.drop_id = d.id AND drop_items.status = 'held'
      RETURNING drop_items.id, drop_items.card, drop_items.added_at),
    sold AS (
      UPDATE cards SET status = 'Sold', sold_price = x.share, sold_at = $6 FROM d, unnest($7::text[], $8::numeric[]) AS x(card_id, share)
      WHERE cards.id = x.card_id AND cards.status IN ('Reserved', 'Listed') RETURNING cards.id)
    INSERT INTO orders (id, kind, drop_id, title, name, email, amount, cards)
      SELECT $2, 'set', d.id, d.title, $3, $4, d.price, coalesce((SELECT jsonb_agg(card ORDER BY added_at, id) FROM items), '[]'::jsonb) FROM d
    RETURNING *`,
  [dropId, orderId, buyer.name, buyer.email, buyer.price, today(), items.map(i => String(i.card_id)), shares]) as Row[];
  if (rows.length) return rowToOrder(rows[0]);
  // Explain why it wasn't bought.
  const detail = await getDrop(dropId);
  const d = detail?.drop;
  if (!d || d.status === 'sold') throw new Refusal('Sorry, someone else just bought this set.');
  if (d.status === 'mystery') throw new Refusal('The sale ended. This set is now open for mystery pulls.');
  if (d.status !== 'live' || Date.parse(d.saleEndsAt) <= Date.now()) throw new Refusal('This set is no longer for sale.');
  if (Date.parse(d.saleStartsAt) > Date.now()) throw new Refusal('This set isn\'t on sale yet.');
  if (d.price !== buyer.price) throw new Refusal(`The price of this set is now $${d.price.toFixed(2)}. Refresh to see it.`);
  throw new Refusal('This set could not be bought. Refresh and try again.');
}

/**
 * Buys one mystery pull: a random sealed card from the set, at the set's flat price. One atomic statement locks the
 * set, picks a sealed card, records the order and marks the card sold, so a card can't be pulled twice.
 */
export async function pullMystery(dropId: string, buyer: Buyer): Promise<{ order: Order; card: CardSnapshot }> {
  const q = await ready();
  const orderId = newId('ORD', 12);
  const rows = await q.query(`WITH d AS (
      SELECT id, title, mystery_price FROM drops WHERE id = $1 AND status = 'mystery' AND mystery_ends_at > now() FOR UPDATE),
    pick AS (
      SELECT i.id FROM drop_items i JOIN d ON i.drop_id = d.id WHERE i.status = 'sealed' ORDER BY random() LIMIT 1 FOR UPDATE OF i SKIP LOCKED),
    item AS (
      UPDATE drop_items SET status = 'pulled', order_id = $2, pulled_at = now() FROM pick WHERE drop_items.id = pick.id RETURNING drop_items.card_id, drop_items.card),
    sold AS (
      UPDATE cards SET status = 'Sold', sold_price = d.mystery_price, sold_at = $5 FROM item, d WHERE cards.id = item.card_id AND cards.status IN ('Reserved', 'Listed') RETURNING cards.id)
    INSERT INTO orders (id, kind, drop_id, title, name, email, amount, cards)
      SELECT $2, 'mystery', d.id, d.title, $3, $4, d.mystery_price, jsonb_build_array(item.card) FROM d, item
    RETURNING *`,
  [dropId, orderId, buyer.name, buyer.email, today()]) as Row[];
  if (!rows.length) {
    const detail = await getDrop(dropId);
    if (detail?.drop.status === 'mystery' && !detail.items.some(i => i.status === 'sealed')) throw new Refusal('Every pull in this set is gone.');
    if (detail?.drop.status === 'live') throw new Refusal('This set is still for sale as a whole. Mystery pulls only open if nobody buys it.');
    throw new Refusal('Mystery pulls for this set are closed.');
  }
  const order = rowToOrder(rows[0]);
  return { order, card: order.cards[0] };
}

// ---------- Shop listings ----------

export async function listListings(filter: 'shop' | 'all' = 'shop'): Promise<Listing[]> {
  const q = await ready();
  const rows = await q.query(`SELECT * FROM listings ${filter === 'shop' ? `WHERE status = 'active'` : ''}
    ORDER BY ${filter === 'shop' ? 'featured DESC, updated_at DESC' : 'created_at DESC'}`) as Row[];
  return rows.map(rowToListing);
}

/** A listing. The storefront sees visible and sold ones; the admin sees every one. */
export async function getListing(id: string, { admin = false } = {}): Promise<Listing | null> {
  const q = await ready();
  const [row] = await q.query(`SELECT * FROM listings WHERE id = $1`, [id]) as Row[];
  if (!row) return null;
  const listing = rowToListing(row);
  return admin || listing.status === 'active' || listing.status === 'sold' ? listing : null;
}

/**
 * Puts an Available vault card in the shop as a hidden listing (Reserved in the vault), prefilled from the card. The
 * admin edits its copy and price, then shows it.
 */
export async function createListing(cardId: string): Promise<Listing> {
  const q = await ready();
  const [card] = await q.query(`${SELECT_VAULT} WHERE c.id = $1`, [cardId]) as Row[];
  if (!card) throw new Refusal('That card is no longer in the vault.');
  if (card.status !== 'Available') throw new Refusal(`That card is ${String(card.status)} in the vault. Only Available cards can be listed.`);
  const snap = snapshotFromRow(card);
  const price = snap.value ?? (card.cost ? Math.ceil(Number(card.cost) * 1.3) : 1);
  try {
    const [row] = await q.query(`WITH c AS (UPDATE cards SET status = 'Reserved' WHERE id = $2 AND status = 'Available' RETURNING id)
      INSERT INTO listings (id, card_id, card, title, subtitle, price) SELECT $1, c.id, $3::jsonb, $4, $5, $6 FROM c RETURNING *`,
    [newId('LST'), cardId, JSON.stringify(snap), snap.title, [snap.subtitle, snap.grade].filter(Boolean).join(' · '), price]) as Row[];
    if (!row) throw new Refusal('That card was just reserved somewhere else. Refresh and try again.');
    return rowToListing(row);
  } catch (error) {
    if (/listings_one_open/.test(String(error))) throw new Refusal('That card already has a listing.');
    throw error;
  }
}

/** Saves a listing's copy, price and flags, and refreshes its card details and photos from the vault. */
export async function updateListing(id: string, input: ListingInput): Promise<Listing> {
  const l = listingInputSchema.parse(input);
  const q = await ready();
  const [card] = await q.query(`${SELECT_VAULT} WHERE c.id = (SELECT card_id FROM listings WHERE id = $1)`, [id]) as Row[];
  const [row] = await q.query(`UPDATE listings SET title = $2, subtitle = $3, description = $4, price = $5, compare_at_price = $6, featured = $7,
      card = coalesce($8::jsonb, card), updated_at = now()
    WHERE id = $1 AND status IN ('hidden', 'active') RETURNING *`,
  [id, l.title, l.subtitle, l.description, l.price, l.compareAtPrice, l.featured, card ? JSON.stringify(snapshotFromRow(card)) : null]) as Row[];
  if (!row) throw new Refusal('Only a hidden or visible listing can be edited. Sold and removed listings are kept as they were.');
  return rowToListing(row);
}

/** Shows or hides a listing in the shop, or removes it (the card goes back to Available). */
export async function setListingStatus(id: string, status: 'active' | 'hidden' | 'removed'): Promise<Listing> {
  const q = await ready();
  const from = status === 'active' ? ['hidden'] : status === 'hidden' ? ['active'] : ['hidden', 'active'];
  const cardStatus = status === 'active' ? 'Listed' : status === 'hidden' ? 'Reserved' : 'Available';
  const rows = await q.query(`WITH l AS (
      UPDATE listings SET status = $2, updated_at = now() WHERE id = $1 AND status = ANY($3::text[]) RETURNING *),
    c AS (UPDATE cards SET status = $4 FROM l WHERE cards.id = l.card_id AND cards.status IN ('Reserved', 'Listed') RETURNING cards.id)
    SELECT * FROM l`, [id, status, from, cardStatus]) as Row[];
  if (rows.length) return rowToListing(rows[0]);
  const current = await getListing(id, { admin: true });
  if (!current) throw new Refusal('That listing no longer exists.');
  if (current.status === status) return current;
  throw new Refusal(current.status === 'sold' ? 'That listing has already sold.' : 'That listing was removed. List the card again from the inventory.');
}

/** Buys a single listed card at the price the customer saw. One statement, so it can only sell once. */
export async function buyListing(id: string, buyer: Buyer & { price: number }): Promise<Order> {
  const q = await ready();
  const orderId = newId('ORD', 12);
  const rows = await q.query(`WITH l AS (
      UPDATE listings SET status = 'sold', sold_at = now(), order_id = $2, updated_at = now() WHERE id = $1 AND status = 'active' AND price = $5 RETURNING *),
    sold AS (
      UPDATE cards SET status = 'Sold', sold_price = l.price, sold_at = $6 FROM l WHERE cards.id = l.card_id AND cards.status IN ('Reserved', 'Listed') RETURNING cards.id)
    INSERT INTO orders (id, kind, listing_id, title, name, email, amount, cards)
      SELECT $2, 'single', l.id, l.title, $3, $4, l.price, jsonb_build_array(l.card) FROM l
    RETURNING *`, [id, orderId, buyer.name, buyer.email, buyer.price, today()]) as Row[];
  if (rows.length) return rowToOrder(rows[0]);
  const current = await getListing(id);
  if (!current) throw new Refusal('This card is no longer for sale.');
  if (current.status === 'sold') throw new Refusal('Sorry, someone else just bought this card.');
  if (current.price !== buyer.price) throw new Refusal(`The price of this card is now $${current.price.toFixed(2)}. Refresh to see it.`);
  throw new Refusal('This card could not be bought. Refresh and try again.');
}

// ---------- Orders ----------

export async function listOrders(): Promise<Order[]> {
  await settleDue();
  const q = await ready();
  return (await q.query(`SELECT * FROM orders ORDER BY created_at DESC`) as Row[]).map(rowToOrder);
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  const q = await ready();
  const rows = await q.query('UPDATE orders SET status = $2 WHERE id = $1 RETURNING id', [id, status]);
  if (!rows.length) throw new Refusal('That order no longer exists.');
}
