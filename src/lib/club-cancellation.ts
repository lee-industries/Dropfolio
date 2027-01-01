import { billingOwner } from './billing';
import type Stripe from 'stripe';
export const SHIPPING_DELAY_SECONDS=7*24*60*60;
export function refundableDrop(paidAt:number|null|undefined,canceledAt:number,shipped:boolean){
 return !shipped&&typeof paidAt==='number'&&canceledAt>=paidAt&&canceledAt<paidAt+SHIPPING_DELAY_SECONDS;
}
export async function handleClubCancellation(stripe:Stripe,subscription:Stripe.Subscription,requestTime:number,priceId:string){
 if(subscription.metadata.dropfolio_plan!=='bronze'||!subscription.metadata.clerk_user_id||!subscription.items.data.some(item=>item.price.id===priceId))return;
 if(!subscription.cancel_at_period_end&&!(subscription.status==='canceled'&&subscription.cancellation_details?.reason==='cancellation_requested'))return;
 const customerId=typeof subscription.customer==='string'?subscription.customer:subscription.customer.id;
 if(!billingOwner(await stripe.customers.retrieve(customerId),subscription.metadata.clerk_user_id))throw Error('Subscription customer ownership mismatch.');
 const invoices=await stripe.invoices.list({subscription:subscription.id,status:'paid',limit:1});const invoice=invoices.data[0];
 if(!invoice)return;
 const when=subscription.canceled_at??requestTime;
 if(!refundableDrop(invoice.status_transitions.paid_at,when,invoice.metadata?.dropfolio_fulfillment==='shipped'))return;
 // Mark the shipment stopped before refunding; duplicate deliveries reuse the same refund key.
 await stripe.invoices.update(invoice.id!,{metadata:{dropfolio_fulfillment:'canceled',dropfolio_canceled_at:String(when)}});
 const payments=await stripe.invoicePayments.list({invoice:invoice.id!,status:'paid',limit:100});
 if(payments.has_more||(!payments.data.length&&invoice.amount_paid>0))throw Error('Invoice refund requires manual review.');
 for(const payment of payments.data){
  if(!payment.amount_paid)continue;
  const reference=payment.payment;
  if(reference.type!=='payment_intent'||!reference.payment_intent)throw Error('Unsupported invoice payment requires manual refund.');
  const id=typeof reference.payment_intent==='string'?reference.payment_intent:reference.payment_intent.id;
  // A previous retry may already have completed a full refund. Check Stripe before issuing another.
  const intent=await stripe.paymentIntents.retrieve(id,{expand:['latest_charge']});
  const charge=intent.latest_charge;
  if(charge&&typeof charge!=='string'&&charge.refunded)continue;
  const refund=await stripe.refunds.create({payment_intent:id,amount:charge&&typeof charge!=='string'?Math.min(payment.amount_paid,charge.amount-charge.amount_refunded):payment.amount_paid,reason:'requested_by_customer',metadata:{dropfolio_invoice:invoice.id!,dropfolio_subscription:subscription.id}},{idempotencyKey:'dropfolio-seven-day-'+invoice.id+'-'+payment.id});
  if(refund.status==='failed'||refund.status==='canceled')throw Error('Refund failed; manual review required.');
 }
 await stripe.invoices.update(invoice.id!,{metadata:{dropfolio_refund:'requested'}});
 if(subscription.status!=='canceled')await stripe.subscriptions.cancel(subscription.id,{invoice_now:false,prorate:false});
}
