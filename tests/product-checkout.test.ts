import test from 'node:test';
import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import { createProductCheckout,productShippingRateId,linkHasProductShipping } from '../src/lib/product-checkout';
test('singles and collections use the existing Flat Rate in one-time checkout with US shipping collection',async()=>{
 const writes:Stripe.Checkout.SessionCreateParams[]=[];
 const stripe={shippingRates:{retrieve:async(id:string)=>({id,active:true,type:'fixed_amount',fixed_amount:{amount:500,currency:'usd'}})},checkout:{sessions:{create:async(input:Stripe.Checkout.SessionCreateParams)=>{writes.push(input);return{url:'https://checkout.stripe.com/fixture'};}}}} as unknown as Stripe;
 for(const productId of ['prod_single','prod_collection'])assert.equal(await createProductCheckout(stripe,'price_card',productId,'usd','https://www.dropfolio.cards'),'https://checkout.stripe.com/fixture');
 for(const input of writes){assert.equal(input.mode,'payment');assert.deepEqual(input.shipping_options,[{shipping_rate:productShippingRateId()}]);assert.deepEqual(input.shipping_address_collection,{allowed_countries:['US']});}
 await assert.rejects(createProductCheckout(stripe,'price_card','prod_card','cad','https://www.dropfolio.cards'),/currency/);assert.equal(writes.length,2);
});
test('archived rates block checkout and monthly links must have exactly the configured shipping rate',async()=>{
 const stripe={shippingRates:{retrieve:async()=>({id:productShippingRateId(),active:false,type:'fixed_amount',fixed_amount:{currency:'usd'}})}} as unknown as Stripe;
 await assert.rejects(createProductCheckout(stripe,'price_card','prod_card','usd','https://www.dropfolio.cards'),/shipping/);
 const link={shipping_options:[{shipping_rate:productShippingRateId()}]} as Stripe.PaymentLink;
 assert.equal(linkHasProductShipping(link),true);assert.equal(linkHasProductShipping({...link,shipping_options:[]}),false);assert.equal(linkHasProductShipping({...link,shipping_options:[{shipping_rate:'shr_free'}]} as Stripe.PaymentLink),false);
});
