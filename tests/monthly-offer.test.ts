import { test } from 'node:test';
import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import { monthlyOfferFromStripe } from '../src/lib/monthly-offer';
const link={active:true,url:'https://buy.stripe.com/example',restrictions:{completed_sessions:{limit:1,count:0}}} as Stripe.PaymentLink;
const item={quantity:1,price:{active:true,type:'one_time',billing_scheme:'per_unit',unit_amount:2500,currency:'usd',product:{id:'prod_card',active:true}}} as Stripe.LineItem;
test('one-purchase monthly offer uses its linked price and actual availability',()=>{
 assert.deepEqual(monthlyOfferFromStripe(link,[item],'prod_card'),{state:'available',amount:2500,currency:'usd',url:link.url});
 assert.equal(monthlyOfferFromStripe({...link,restrictions:{completed_sessions:{limit:1,count:1}}},[item],'prod_card').state,'out_of_stock');
 assert.equal(monthlyOfferFromStripe({...link,active:false},[item],'prod_card').state,'out_of_stock');
 assert.equal(monthlyOfferFromStripe({...link,restrictions:{completed_sessions:{limit:2,count:0}}},[item],'prod_card').state,'unavailable');
 assert.equal(monthlyOfferFromStripe(link,[item],'prod_other').state,'unavailable');
 assert.equal(monthlyOfferFromStripe(link,[item,item],'prod_card').state,'unavailable');
});
