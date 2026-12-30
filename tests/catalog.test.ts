import { test } from 'node:test';
import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import { cardFromLink, formatPrice } from '../src/lib/catalog';
const link = { id: 'plink_test', active: true, url: 'https://buy.stripe.com/test' } as Stripe.PaymentLink;
const item = { quantity: 1, price: { active: true, type: 'one_time', billing_scheme: 'per_unit', unit_amount: 2500, currency: 'usd', product: { id: 'prod_card', active: true, name: 'Card', description: 'Rookie', images: ['https://example.com/card.jpg'], metadata: {} } } } as Stripe.LineItem;
test('catalog uses the linked price and Stripe product photos', () => {
  const card = cardFromLink(link, [item])!;
  assert.equal(card.title, 'Card');
  assert.equal(card.checkoutUrl, link.url);
  assert.equal(formatPrice(card), '$25.00');
  assert.equal(card.images[0], 'https://example.com/card.jpg');
});
test('inactive, bundled, hidden, recurring and variable prices are excluded', () => {
  assert.equal(cardFromLink({ ...link, active: false }, [item]), null);
  assert.equal(cardFromLink(link, [item, item]), null);
  for (const change of [ { active: false }, { type: 'recurring' }, { unit_amount: null }, { custom_unit_amount: { enabled: true } }, { product: { active: false } }, { product: { active: true, metadata: { dropfolio: 'hidden' } } } ]) {
    assert.equal(cardFromLink(link, [{ ...item, price: { ...item.price, ...change } } as Stripe.LineItem]), null);
  }
});
test('currency display supports zero and three decimal currencies', () => {
  assert.equal(formatPrice({ amount: 1000, currency: 'jpy' }), '¥1,000');
  assert.match(formatPrice({ amount: 1234, currency: 'kwd' }), /1\.234/);
});

import { cardFromProduct } from '../src/lib/catalog';
test('active products appear without any Payment Link', () => {
  const product = { id: 'prod_direct', active: true, name: 'Tank Dell PSA 10', description: null, images: [], metadata: {}, default_price: { id: 'price_direct', active: true, type: 'one_time', billing_scheme: 'per_unit', unit_amount: 6000, currency: 'usd' } } as unknown as Stripe.Product;
  const card = cardFromProduct(product)!;
  assert.equal(card.id, 'prod_direct');
  assert.equal(card.priceId, 'price_direct');
  assert.equal(formatPrice(card), '$60.00');
  assert.equal(cardFromProduct({ ...product, active: false }), null);
  assert.equal(cardFromProduct({ ...product, default_price: null }), null);
  assert.equal(cardFromProduct({ ...product, metadata: { dropfolio: 'hidden' } }), null);
});

import { groupDrops, productKind } from '../src/lib/catalog';
test('collection metadata determines grouping and card count; untagged products remain singles', () => {
  assert.deepEqual(productKind({}), { kind: 'single', cardCount: null });
  assert.deepEqual(productKind({ dropfolio_type: 'collection', card_count: '3' }), { kind: 'collection', cardCount: 3 });
  assert.deepEqual(productKind({ dropfolio_type: 'collection', card_count: '-1' }), { kind: 'collection', cardCount: null });
  const product = { id: 'prod_collection', active: true, name: 'Houston Hometown', images: ['https://example.com/1.png','https://example.com/2.png','https://example.com/3.png'], metadata: { dropfolio_type: 'collection', card_count: '3' }, default_price: { id: 'price_collection', active: true, type: 'one_time', billing_scheme: 'per_unit', unit_amount: 7500, currency: 'usd' } } as unknown as Stripe.Product;
  const collection = cardFromProduct(product)!;
  assert.equal(collection.kind, 'collection');assert.equal(collection.cardCount, 3);assert.equal(collection.images.length, 3);
  const single = cardFromProduct({ ...product, id: 'prod_single', metadata: { dropfolio_type: 'single' } })!;
  assert.deepEqual(groupDrops([single, collection]), { collections: [collection], singles: [single] });
  assert.equal(cardFromProduct({ ...product, active: false }), null);
  assert.equal(cardFromProduct({ ...product, default_price: { ...product.default_price as Stripe.Price, type: 'recurring' } }), null);
});
