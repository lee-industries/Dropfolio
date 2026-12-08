/**
 * Reading cards from the vault (the Cardfolio app's tables, in the shared database). Dropfolio never changes how
 * Cardfolio stores cards; it only reads them and moves their status as they're listed and sold:
 *
 *   added to a draft set  Available → Reserved      published        Reserved → Listed
 *   listed in the shop    hidden: Reserved, visible in the shop: Listed
 *   bought / pulled       → Sold (with sale price and date)
 *   returned to stock     (removed, cancelled, unpulled)  Reserved/Listed → Available
 */
import type { CardSnapshot } from './drops';

type Row = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
const json = (v: unknown): unknown => (typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return null; } })() : v);
const list = (v: unknown) => { const parsed = json(v); return Array.isArray(parsed) ? parsed : []; };

/** A vault card as the storefront shows it. Pure, so it's unit-tested against Cardfolio's row shape. */
export function snapshotFromRow(r: Row): CardSnapshot {
  const sales = list(r.sales).map(s => Number((s as { price?: unknown }).price)).filter(n => Number.isFinite(n));
  const value = sales.length ? Math.round((sales.reduce((n, p) => n + p, 0) / sales.length) * 100) / 100 : null;
  const graded = r.condition === 'Graded';
  const grade = graded ? [str(r.grader), str(r.grade)].filter(Boolean).join(' ') || 'Graded' : 'Raw';
  const photos = list(r.photos).filter((p): p is string => typeof p === 'string');
  const photo = photos[0] ?? null;

  if (r.kind === 'sports') {
    const s = (json(r.sports) ?? {}) as Row;
    const maker = str(s.manufacturer) === str(s.product) ? '' : str(s.manufacturer);
    const product = [str(s.year), maker, str(s.product)].filter(Boolean).join(' ');
    return {
      kind: 'sports', title: str(s.player) || 'Unknown player',
      subtitle: [product || str(s.sport), str(s.insert_set), str(s.parallel), str(s.number) && `#${str(s.number)}`, str(s.serial)].filter(Boolean).join(' · '),
      grade, tag: str(s.sport) || 'Sports', photo, photos, value,
    };
  }
  const p = (json(r.pokemon) ?? {}) as Row;
  const language = str(p.language);
  return {
    kind: 'pokemon', title: str(p.name) || 'Unknown card',
    subtitle: [str(p.expansion) || str(p.series), str(p.number) && `#${str(p.number)}`].filter(Boolean).join(' · '),
    grade, tag: language && language !== 'English' ? language : 'Pokémon', photo, photos, value,
  };
}

/** Every vault card with its identity, in Cardfolio's layout (cards + pokemon_cards / sports_cards). */
export const SELECT_VAULT = `SELECT c.id, c.seq, c.kind, c.condition, c.grader, c.grade, c.cert, c.cost, c.status, c.sold_price, c.sold_at, c.photos, c.sales,
    to_jsonb(p) AS pokemon, to_jsonb(s) AS sports
  FROM cards c LEFT JOIN pokemon_cards p ON p.card_id = c.id LEFT JOIN sports_cards s ON s.card_id = c.id`;

/** A vault card as the admin's raw inventory shows it: the storefront snapshot plus Cardfolio's own fields. */
export type VaultCard = CardSnapshot & {
  id: string;
  /** Cardfolio's status: Available, Reserved, Listed, Personal, Sold. */
  status: string;
  cert: string;
  cost: number | null;
  soldPrice: number | null;
  soldAt: string | null;
  /** The set it's in right now, if any. */
  set: { id: string; title: string; status: string } | null;
  /** Its shop listing, unless that was removed. */
  listing: { id: string; title: string; price: number; status: string } | null;
};

/** A row of SELECT_VAULT plus `in_set` and `in_listing` (json objects or null). */
export function vaultCardFromRow(r: Row): VaultCard {
  const set = json(r.in_set) as Row | null;
  const listing = json(r.in_listing) as Row | null;
  return {
    id: str(r.id), ...snapshotFromRow(r), status: str(r.status), cert: str(r.cert), cost: num(r.cost), soldPrice: num(r.sold_price), soldAt: str(r.sold_at) || null,
    set: set ? { id: str(set.id), title: str(set.title), status: str(set.status) } : null,
    listing: listing ? { id: str(listing.id), title: str(listing.title), price: Number(listing.price), status: str(listing.status) } : null,
  };
}
