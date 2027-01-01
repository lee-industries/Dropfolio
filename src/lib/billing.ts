import type Stripe from 'stripe';
export function verifiedBronze(subscriptions: Stripe.Subscription[], priceId: string, userId: string) {
  return subscriptions.find(subscription => subscription.status === 'active' && subscription.metadata.clerk_user_id === userId && subscription.metadata.dropfolio_plan === 'bronze' && subscription.items.data.some(item => item.price.id === priceId && item.quantity === 1)) ?? null;
}
export function billingOwner(customer: Stripe.Customer | Stripe.DeletedCustomer, userId: string) {
  return !customer.deleted && customer.metadata.clerk_user_id === userId;
}
export const BILLING_EVENTS = ['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','invoice.paid','invoice.payment_failed'];
