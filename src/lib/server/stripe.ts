import { monthlyHighlight } from '@/content/highlights';
import { monthlyOfferFromStripe, type MonthlyOffer } from '@/lib/monthly-offer';
import 'server-only';
import Stripe from 'stripe';
import { cache } from 'react';
import { cardFromProduct, type CatalogCard } from '../catalog';

function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('Stripe is not configured');
  return new Stripe(key);
}
export const listCards = cache(async (): Promise<CatalogCard[]> => {
  const cards: CatalogCard[] = [];
  const monthly = await getMonthlyOffer();
  for await (const product of stripe().products.list({ active: true, limit: 100, expand: ['data.default_price'] })) {
    const card = cardFromProduct(product);
    if (!card) continue;
    const limited = card.limitedPaymentLinkId ? await getProductOffer(card.id,card.limitedPaymentLinkId) : card.id === monthlyHighlight.monthlyOffer?.productId ? monthly : null;
    if (limited && limited.state !== 'available') continue;
    if (limited?.amount != null && limited.currency) { card.amount=limited.amount; card.currency=limited.currency; }
    cards.push(card);
  }
  return cards;
});
export async function getCard(id: string): Promise<CatalogCard | null> {
  if (!/^prod_[a-zA-Z0-9]+$/.test(id)) return null;
  if (id === monthlyHighlight.monthlyOffer?.productId && (await getMonthlyOffer()).state !== 'available') return null;
  try {
    const product = await stripe().products.retrieve(id, { expand: ['default_price'] });
    const linkId = product.metadata.dropfolio_monthly_link;
    const offer = linkId ? await getProductOffer(id,linkId) : null;
    if (offer && offer.state !== 'available') return null;
    const card = cardFromProduct(product);
    if (card && offer?.amount != null && offer.currency) { card.amount=offer.amount; card.currency=offer.currency; }
    return card;
  }
  catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError && error.statusCode === 404) return null;
    throw error;
  }
}
export async function createCheckout(card: CatalogCard, origin: string) {
  if (card.limitedPaymentLinkId || card.id === monthlyHighlight.monthlyOffer?.productId) {
    const offer = card.limitedPaymentLinkId ? await getProductOffer(card.id,card.limitedPaymentLinkId) : await getMonthlyOffer();
    if (offer.state !== 'available' || !offer.url) throw new Error('Monthly offer unavailable');
    return offer.url;
  }
  if (!card.priceId) throw new Error('Missing price');
  const session = await stripe().checkout.sessions.create({
    mode: 'payment', line_items: [{ price: card.priceId, quantity: 1 }],
    shipping_address_collection: { allowed_countries: ['US'] },
    success_url: `${origin}/drops?checkout=complete`, cancel_url: `${origin}/drops/${card.id}`,
    metadata: { productId: card.id },
  });
  if (!session.url) throw new Error('Missing checkout URL');
  return session.url;
}


export const getProductOffer = cache(async (productId: string, paymentLinkId: string): Promise<MonthlyOffer> => {
  try {
    const client = stripe();
    const [link, items] = await Promise.all([client.paymentLinks.retrieve(paymentLinkId), client.paymentLinks.listLineItems(paymentLinkId, { limit: 2, expand: ['data.price.product'] })]);
    if (items.has_more) return { state: 'unavailable' };
    return monthlyOfferFromStripe(link, items.data, productId);
  } catch (error) {
    console.error('Monthly offer availability could not be checked', error instanceof Error ? error.name : 'Error');
    return { state: 'unavailable' };
  }
});
export const getMonthlyOffer = cache(async (): Promise<MonthlyOffer> => {
  const config = monthlyHighlight.monthlyOffer;
  return config ? getProductOffer(config.productId,config.paymentLinkId) : { state: 'coming_soon' };
});
