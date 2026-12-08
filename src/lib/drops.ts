/**
 * Dropfolio's rules for sets ("drops") and single-card listings.
 *
 * A set:
 *   draft ──publish──▶ live: upcoming → on sale (the whole set at one flat price until saleEndsAt)
 *                        │
 *                        ├─ someone buys it ───▶ sold     (one order; every card Sold)
 *                        └─ unsold at the end ─▶ mystery  (each card a sealed pull at one flat price,
 *                                                          until mysteryEndsAt or every pull is gone)
 *   mystery end ─▶ closed (unpulled cards go back to standard inventory)
 *   draft or live ─cancel─▶ cancelled (cards go back to inventory)
 *
 * A listing: one vault card in the shop, with the admin's own title, description and price.
 *   hidden (Reserved in the vault) ⇄ active (Listed) ─buy─▶ sold (Sold);  removed ─▶ back to Available
 *
 * Pure functions only, so the rules are unit-tested without a database.
 */
import { z } from 'zod';

export type DropStatus = 'draft' | 'live' | 'sold' | 'mystery' | 'closed' | 'cancelled';
/** What a visitor sees right now. 'settling' is a set past its deadline that hasn't been settled yet. */
export type Phase = 'draft' | 'upcoming' | 'onsale' | 'settling' | 'sold' | 'mystery' | 'closed' | 'cancelled';

/** What the storefront shows about a card, copied from the vault when it's added to a set or listed. */
export type CardSnapshot = {
  kind: 'pokemon' | 'sports';
  title: string;
  subtitle: string;
  /** "PSA 10" or "Raw". */
  grade: string;
  /** "Japanese", "Basketball"… */
  tag: string;
  /** The first photo, used on tiles. */
  photo: string | null;
  /** Every photo (front, back…). Older snapshots may not have it. */
  photos?: string[];
  /** The vault's market value (average of recorded sales), if known. */
  value: number | null;
};

export type ItemStatus = 'held' | 'sealed' | 'pulled' | 'sold' | 'returned';
export type DropItem = { id: string; dropId: string; cardId: string; card: CardSnapshot; status: ItemStatus; orderId: string | null; pulledAt: string | null };

export type Drop = {
  id: string;
  title: string;
  description: string;
  status: DropStatus;
  /** The flat price for the whole set. */
  price: number;
  mysteryPrice: number;
  /** How long the mystery window runs after the set goes unsold. */
  mysteryHours: number;
  saleStartsAt: string;
  saleEndsAt: string;
  mysteryEndsAt: string | null;
  createdAt: string;
  publishedAt: string | null;
  settledAt: string | null;
};

export type ListingStatus = 'hidden' | 'active' | 'sold' | 'removed';
export const LISTING_STATUS_LABEL: Record<ListingStatus, string> = { hidden: 'Hidden', active: 'In the shop', sold: 'Sold', removed: 'Removed' };
export type Listing = {
  id: string;
  cardId: string;
  /** The vault card as it was when listed (refreshed whenever the listing is saved). */
  card: CardSnapshot;
  title: string;
  /** A short line under the title, e.g. "Sword & Shield · #210/172". */
  subtitle: string;
  description: string;
  price: number;
  /** An optional "was" price shown struck through. */
  compareAtPrice: number | null;
  featured: boolean;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
  soldAt: string | null;
};

export type OrderKind = 'set' | 'mystery' | 'single';
export const ORDER_KIND_LABEL: Record<OrderKind, string> = { set: 'Set purchase', mystery: 'Mystery pull', single: 'Single card' };
export type OrderStatus = 'pending_payment' | 'paid' | 'shipped' | 'cancelled';
export const ORDER_STATUSES: readonly OrderStatus[] = ['pending_payment', 'paid', 'shipped', 'cancelled'];
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = { pending_payment: 'Pending payment', paid: 'Paid', shipped: 'Shipped', cancelled: 'Cancelled' };
export type Order = {
  id: string; kind: OrderKind; dropId: string | null; listingId: string | null;
  /** What was bought: the set's or the listing's title. */
  title: string;
  name: string; email: string; amount: number; status: OrderStatus; createdAt: string; cards: CardSnapshot[];
};

// ---------- Phases ----------

export function phaseOf(drop: Pick<Drop, 'status' | 'saleStartsAt' | 'saleEndsAt' | 'mysteryEndsAt'>, now = new Date()): Phase {
  const t = now.getTime();
  if (drop.status === 'live') {
    if (t < Date.parse(drop.saleStartsAt)) return 'upcoming';
    return t < Date.parse(drop.saleEndsAt) ? 'onsale' : 'settling';
  }
  if (drop.status === 'mystery' && drop.mysteryEndsAt && t >= Date.parse(drop.mysteryEndsAt)) return 'settling';
  return drop.status;
}

export const roundCents = (n: number) => Math.round(n * 100) / 100;

/** The set's estimated value: the sum of the vault values that are known. */
export const setValue = (cards: readonly Pick<CardSnapshot, 'value'>[]) => roundCents(cards.reduce((n, c) => n + (c.value ?? 0), 0));

/**
 * Splits a set's price across its cards for each card's sale record: in proportion to their vault values when every
 * card has one, evenly otherwise. Cents always add up to the total.
 */
export function allocate(total: number, values: readonly (number | null)[]): number[] {
  if (!values.length) return [];
  const cents = Math.round(total * 100);
  const known = values.every(v => v !== null && v > 0);
  const weights = known ? (values as number[]) : values.map(() => 1);
  const sum = weights.reduce((n, w) => n + w, 0);
  const shares = weights.map(w => Math.floor((cents * w) / sum));
  let left = cents - shares.reduce((n, s) => n + s, 0);
  // Hand out the leftover cents to the largest weights first, so the split stays as fair as possible.
  const order = weights.map((w, i) => i).sort((a, b) => weights[b] - weights[a]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) shares[order[k]]++;
  return shares.map(s => s / 100);
}

/** "40% off" style saving, or null when there's no higher compare-at price. */
export const discountPercent = (price: number, compareAt: number | null) =>
  compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : null;

// ---------- Input ----------

const money = (label: string) => z.number({ error: `Enter the ${label}.` }).positive(`The ${label} must be more than $0.`).max(10_000_000);
const isoTime = z.string().refine(v => !Number.isNaN(Date.parse(v)), 'Enter a valid date and time.');

/** A set as the admin edits it. Every field is editable in a draft; once published only the title and description are. */
export const dropInputSchema = z.object({
  title: z.string().trim().min(1, 'Give the set a title.').max(120),
  description: z.string().trim().max(4000).default(''),
  price: money('set price'),
  mysteryPrice: money('mystery pull price'),
  mysteryHours: z.number().int().min(1, 'The mystery window is at least 1 hour.').max(720, 'The mystery window is at most 30 days.'),
  saleStartsAt: isoTime,
  saleEndsAt: isoTime,
}).refine(d => Date.parse(d.saleEndsAt) > Date.parse(d.saleStartsAt), { message: 'The sale must end after it starts.', path: ['saleEndsAt'] });
export type DropInput = z.input<typeof dropInputSchema>;

/** The marketing copy of a published set, which stays editable. */
export const dropCopySchema = z.object({
  title: z.string().trim().min(1, 'Give the set a title.').max(120),
  description: z.string().trim().max(4000).default(''),
});

/** What must be true before a draft goes live. */
export function publishProblem(drop: Pick<Drop, 'saleEndsAt' | 'saleStartsAt'>, itemCount: number, now = new Date()): string | null {
  if (!itemCount) return 'Add at least one card to the set.';
  if (Date.parse(drop.saleEndsAt) <= now.getTime()) return 'The sale end time is in the past. Pick a later end time.';
  if (Date.parse(drop.saleEndsAt) <= Date.parse(drop.saleStartsAt)) return 'The sale must end after it starts.';
  return null;
}

/** A shop listing as the admin edits it. */
export const listingInputSchema = z.object({
  title: z.string().trim().min(1, 'Give the listing a title.').max(140),
  subtitle: z.string().trim().max(200).default(''),
  description: z.string().trim().max(6000).default(''),
  price: money('price'),
  compareAtPrice: z.number().positive().max(10_000_000).nullable().default(null),
  featured: z.boolean().default(false),
}).refine(l => l.compareAtPrice === null || l.compareAtPrice > l.price, { message: 'The "was" price must be higher than the price, or left empty.', path: ['compareAtPrice'] });
export type ListingInput = z.input<typeof listingInputSchema>;

const customer = {
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  email: z.string().trim().toLowerCase().max(160).email('Enter a valid email address.'),
};
export const pullSchema = z.object(customer);
/** Buying a set or a single at the price the customer saw, so a price change in between is caught. */
export const buySchema = z.object({ ...customer, price: z.number({ error: 'The price is missing. Refresh and try again.' }).positive() });

// ---------- Display ----------

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money$ = (n: number) => usd.format(Number.isFinite(n) ? n : 0);

/** "2d 4h", "3h 12m", "45s". */
export function timeLeft(until: string, now = Date.now()): string {
  let s = Math.max(0, Math.floor((Date.parse(until) - now) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}

/** Shows a customer's name publicly as "Jordan K." so emails and full names stay private. */
export function publicName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Someone';
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
