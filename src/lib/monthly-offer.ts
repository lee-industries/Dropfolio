import type Stripe from 'stripe';
export type MonthlyOffer = { state: 'coming_soon' | 'available' | 'out_of_stock' | 'unavailable'; amount?: number; currency?: string; url?: string };
export function monthlyOfferFromStripe(link: Stripe.PaymentLink, items: Stripe.LineItem[], productId: string): MonthlyOffer {
  const item = items[0], price = item?.price, product = price?.product;
  if (link.restrictions?.completed_sessions?.limit !== 1 || items.length !== 1 || item.quantity !== 1 || link.optional_items?.length || !price || price.type !== 'one_time' || price.billing_scheme !== 'per_unit' || price.unit_amount == null || !product || typeof product === 'string' || product.deleted || product.id !== productId) return { state: 'unavailable' };
  const money = { amount: price.unit_amount, currency: price.currency };
  if (!link.active || link.restrictions.completed_sessions.count >= 1 || !product.active || !price.active) return { state: 'out_of_stock', ...money };
  return { state: 'available', ...money, url: link.url };
}
