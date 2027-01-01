import type Stripe from 'stripe';
import settings from '../content/checkout-settings.json';
export function productShippingRateId(){
  return process.env.STRIPE_PRODUCT_SHIPPING_RATE_ID || settings.productShippingRateId;
}
export async function productShippingOptions(stripe:Stripe,currency:string){
  const rate=await stripe.shippingRates.retrieve(productShippingRateId());
  if(!rate.active||rate.type!=='fixed_amount'||rate.fixed_amount?.currency!==currency)throw Error('Product shipping is unavailable for this currency.');
  return [{shipping_rate:rate.id}];
}
export async function createProductCheckout(stripe:Stripe,priceId:string,productId:string,currency:string,origin:string){
  const shipping_options=await productShippingOptions(stripe,currency);
  const session=await stripe.checkout.sessions.create({
    mode:'payment',line_items:[{price:priceId,quantity:1}],shipping_options,
    shipping_address_collection:{allowed_countries:['US']},
    success_url:`${origin}/drops?checkout=complete`,cancel_url:`${origin}/drops/${productId}`,
    metadata:{productId},
  });
  if(!session.url)throw Error('Missing checkout URL');
  return session.url;
}
export function linkHasProductShipping(link:Stripe.PaymentLink){
  return link.shipping_options?.length===1&&link.shipping_options[0].shipping_rate===productShippingRateId();
}
