import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate, buySchema, discountPercent, dropCopySchema, dropInputSchema, listingInputSchema, phaseOf, publicName, publishProblem, pullSchema, setValue, timeLeft } from '../src/lib/drops';
import { snapshotFromRow, vaultCardFromRow } from '../src/lib/vault';

const NOW = new Date('2026-12-01T12:00:00Z');
const at = (hours: number) => new Date(NOW.getTime() + hours * 3600_000).toISOString();

test('a set moves through its phases on the clock', () => {
  const live = { status: 'live' as const, saleStartsAt: at(1), saleEndsAt: at(5), mysteryEndsAt: null };
  assert.equal(phaseOf(live, NOW), 'upcoming');
  assert.equal(phaseOf({ ...live, saleStartsAt: at(-1) }, NOW), 'onsale');
  assert.equal(phaseOf({ ...live, saleStartsAt: at(-5), saleEndsAt: at(-1) }, NOW), 'settling', 'past the deadline, waiting to be settled');
  assert.equal(phaseOf({ ...live, status: 'mystery', mysteryEndsAt: at(2) }, NOW), 'mystery');
  assert.equal(phaseOf({ ...live, status: 'mystery', mysteryEndsAt: at(-2) }, NOW), 'settling');
  for (const s of ['draft', 'sold', 'closed', 'cancelled'] as const) assert.equal(phaseOf({ ...live, status: s }, NOW), s);
});

test('a set price is split across the cards by value, to the cent', () => {
  assert.deepEqual(allocate(300, [100, 200]), [100, 200]);
  assert.deepEqual(allocate(100, [null, 50, 50]), [33.34, 33.33, 33.33], 'evenly when any value is unknown');
  const split = allocate(1000, [12.5, 300, 87.5]);
  assert.equal(Math.round(split.reduce((n, s) => n + s, 0) * 100), 100000);
  assert.ok(split[1] > split[2] && split[2] > split[0]);
  assert.deepEqual(allocate(10, []), []);
  assert.equal(setValue([{ value: 10.1 }, { value: null }, { value: 5.25 }]), 15.35);
});

test('set terms are validated before they are saved or published', () => {
  const ok = { title: 'Vintage holos', price: 250, mysteryPrice: 25, mysteryHours: 48, saleStartsAt: at(1), saleEndsAt: at(72) };
  assert.doesNotThrow(() => dropInputSchema.parse(ok));
  assert.throws(() => dropInputSchema.parse({ ...ok, title: ' ' }), /title/);
  assert.throws(() => dropInputSchema.parse({ ...ok, price: 0 }), /set price/);
  assert.throws(() => dropInputSchema.parse({ ...ok, saleEndsAt: at(0) }), /end after it starts/);
  assert.throws(() => dropInputSchema.parse({ ...ok, mysteryPrice: 0 }), /mystery pull price/);
  assert.throws(() => dropInputSchema.parse({ ...ok, mysteryHours: 0 }), /at least 1 hour/);
  assert.deepEqual(dropCopySchema.parse({ ...ok, title: ' Renamed ', price: 1 }), { title: 'Renamed', description: '' }, 'a published set only takes new copy');
  assert.equal(publishProblem({ saleStartsAt: at(1), saleEndsAt: at(72) }, 0, NOW), 'Add at least one card to the set.');
  assert.match(publishProblem({ saleStartsAt: at(-10), saleEndsAt: at(-1) }, 3, NOW)!, /in the past/);
  assert.equal(publishProblem({ saleStartsAt: at(1), saleEndsAt: at(72) }, 3, NOW), null);
});

test('shop listings: copy, price and an optional higher "was" price', () => {
  const ok = { title: 'Arceus VSTAR PSA 10', price: 120 };
  assert.deepEqual(listingInputSchema.parse(ok), { ...ok, subtitle: '', description: '', compareAtPrice: null, featured: false });
  assert.throws(() => listingInputSchema.parse({ ...ok, price: 0 }), /price/);
  assert.throws(() => listingInputSchema.parse({ ...ok, compareAtPrice: 100 }), /higher than the price/);
  assert.equal(listingInputSchema.parse({ ...ok, compareAtPrice: 150 }).compareAtPrice, 150);
  assert.equal(discountPercent(120, 150), 20);
  assert.equal(discountPercent(120, null), null);
  assert.equal(discountPercent(120, 100), null);
});

test('customers give a name, a real email and the price they saw; public pages show only first name and initial', () => {
  assert.equal(buySchema.parse({ name: ' Jordan Kim ', email: 'Jordan@Example.com ', price: 120 }).email, 'jordan@example.com');
  assert.throws(() => buySchema.parse({ name: 'Jordan', email: 'not-an-email', price: 10 }), /valid email/);
  assert.throws(() => buySchema.parse({ name: 'Jordan', email: 'a@b.co' }), /price is missing/);
  assert.throws(() => pullSchema.parse({ name: '', email: 'a@b.co' }), /your name/);
  assert.equal(publicName('Jordan Lee Kim'), 'Jordan K.');
  assert.equal(publicName('Madonna'), 'Madonna');
  assert.equal(publicName('  '), 'Someone');
  assert.equal(timeLeft(at(50), NOW.getTime()), '2d 2h');
  assert.equal(timeLeft(at(0.5), NOW.getTime()), '30m 0s');
  assert.equal(timeLeft(at(-1), NOW.getTime()), '0s');
});

test('vault cards (Cardfolio rows) become storefront snapshots and inventory rows', () => {
  const row = {
    id: 'CRD-1', kind: 'pokemon', condition: 'Graded', grader: 'PSA', grade: '10', cert: '123', cost: '80.00', status: 'Listed', photos: ['a1.jpg', 'a2.jpg'],
    sales: [{ price: 100 }, { price: 150 }], pokemon: { series: 'Sword & Shield', expansion: 'VSTAR Universe', name: 'Arceus VSTAR', number: '210/172', language: 'Japanese' }, sports: null,
  };
  assert.deepEqual(snapshotFromRow(row), { kind: 'pokemon', title: 'Arceus VSTAR', subtitle: 'VSTAR Universe · #210/172', grade: 'PSA 10', tag: 'Japanese', photo: 'a1.jpg', photos: ['a1.jpg', 'a2.jpg'], value: 125 });
  const inv = vaultCardFromRow({ ...row, sold_price: null, sold_at: null, in_set: null, in_listing: JSON.stringify({ id: 'LST-1', title: 'Arceus', price: '140.00', status: 'active' }) });
  assert.equal(inv.cost, 80);
  assert.equal(inv.status, 'Listed');
  assert.deepEqual(inv.listing, { id: 'LST-1', title: 'Arceus', price: 140, status: 'active' });
  assert.equal(inv.set, null);

  const sports = snapshotFromRow({
    id: 'CRD-2', kind: 'sports', condition: 'Raw', grader: '', grade: '', photos: '[]', sales: '[]',
    sports: JSON.stringify({ sport: 'Football', manufacturer: 'Panini', product: 'Prizm', year: '2017', player: 'Patrick Mahomes II', number: '269', parallel: 'Silver', insert_set: '', serial: '37/50' }), pokemon: null,
  });
  assert.deepEqual(sports, { kind: 'sports', title: 'Patrick Mahomes II', subtitle: '2017 Panini Prizm · Silver · #269 · 37/50', grade: 'Raw', tag: 'Football', photo: null, photos: [], value: null });
  assert.equal(snapshotFromRow({ kind: 'pokemon', condition: 'Raw', pokemon: { name: 'Pikachu', language: 'English' } }).tag, 'Pokémon');
});
