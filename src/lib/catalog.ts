import type Stripe from 'stripe';

export type CatalogCard = { kind: 'single' | 'collection'; cardCount: number | null; id: string; title: string; description: string; images: string[]; amount: number; currency: string; checkoutUrl: string; priceId?: string; limitedPaymentLinkId?: string };

// Only single-product, fixed-price links are storefront listings. Stripe owns availability.
export function cardFromLink(link: Stripe.PaymentLink, items: Stripe.LineItem[]): CatalogCard | null {
  if (!link.active || items.length !== 1 || link.optional_items?.length) return null;
  const item = items[0];
  const price = item.price;
  const product = price?.product;
  if (!price?.active || price.type !== 'one_time' || price.billing_scheme !== 'per_unit' || price.unit_amount == null || price.custom_unit_amount || item.quantity !== 1 || !product || typeof product === 'string' || product.deleted || !product.active) return null;
  if (product.metadata.dropfolio === 'hidden') return null;
  return { id: link.id, title: product.name, description: product.description ?? '', images: product.images, amount: price.unit_amount, currency: price.currency, checkoutUrl: link.url, ...productKind(product.metadata) };
}

export function formatPrice(card: Pick<CatalogCard, 'amount' | 'currency'>) {
  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: card.currency });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(card.amount / 10 ** digits);
}

export function cardFromProduct(product: Stripe.Product): CatalogCard | null {
  const price = product.default_price;
  if (!product.active || product.metadata.dropfolio === 'hidden' || !price || typeof price === 'string' || !price.active || price.type !== 'one_time' || price.billing_scheme !== 'per_unit' || price.unit_amount == null || price.custom_unit_amount) return null;
  return { id: product.id, title: product.name, description: product.description ?? '', images: product.images, amount: price.unit_amount, currency: price.currency, checkoutUrl: '', priceId: price.id, limitedPaymentLinkId: product.metadata.dropfolio_monthly_link, ...productKind(product.metadata) };
}


export function productKind(metadata: Record<string, string>) {
  const kind = metadata.dropfolio_type === 'collection' ? 'collection' as const : 'single' as const;
  const count = Number(metadata.card_count);
  return { kind, cardCount: kind === 'collection' && Number.isInteger(count) && count > 0 && count <= 100 ? count : null };
}
export function groupDrops(cards: CatalogCard[]) {
  return { collections: cards.filter(card => card.kind === 'collection'), singles: cards.filter(card => card.kind === 'single') };
}
