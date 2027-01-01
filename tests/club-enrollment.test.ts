import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUB_TERMS } from '../src/content/club-terms';
import { validateEnrollment,validateTermsAcceptance } from '../src/lib/club-enrollment';
import { refundableDrop,handleClubCancellation,SHIPPING_DELAY_SECONDS } from '../src/lib/club-cancellation';
import type Stripe from 'stripe';
const enrollment={primary_team:'nfl:hou',secondary_team:'nba:hou',termsAccepted:true,termsVersion:CLUB_TERMS.version};
test('enrollment requires explicit current consent, valid distinct teams, and no injected status',()=>{
 assert.equal(validateEnrollment(enrollment).termsVersion,CLUB_TERMS.version);
 for(const patch of [{termsAccepted:false},{termsAccepted:'true'},{termsVersion:'old'},{primary_team:'Houston'},{secondary_team:'nfl:hou'},{membership_tier:'bronze'}])assert.throws(()=>validateEnrollment({...enrollment,...patch}));
 assert.throws(()=>validateTermsAcceptance({}));
});
test('refund cutoff uses seven elapsed days and excludes shipped or unpaid drops',()=>{
 assert.equal(refundableDrop(100,100,false),true);assert.equal(refundableDrop(100,100+SHIPPING_DELAY_SECONDS-1,false),true);assert.equal(refundableDrop(100,100+SHIPPING_DELAY_SECONDS,false),false);assert.equal(refundableDrop(100,99,false),false);assert.equal(refundableDrop(100,101,true),false);assert.equal(refundableDrop(null,101,false),false);
});
function cancellationFixture(){
 const state={shipped:false,refunded:false,refundCalls:0,cancelCalls:0,invoiceWrites:[] as Record<string,unknown>[],owner:'user_ours'};
 const subscription={id:'sub_ours',customer:'cus_ours',metadata:{clerk_user_id:'user_ours',dropfolio_plan:'bronze'},status:'active',cancel_at_period_end:true,canceled_at:200,items:{data:[{price:{id:'price_bronze'}}]}} as unknown as Stripe.Subscription;
 const stripe={customers:{retrieve:async()=>({id:'cus_ours',metadata:{clerk_user_id:state.owner}})},invoices:{list:async()=>({data:[{id:'in_ours',amount_paid:799,status_transitions:{paid_at:100},metadata:{dropfolio_fulfillment:state.shipped?'shipped':'awaiting_shipping'}}]}),update:async(_:string,data:Record<string,unknown>)=>{state.invoiceWrites.push(data);}},invoicePayments:{list:async()=>({has_more:false,data:[{id:'inpay_ours',amount_paid:799,payment:{type:'payment_intent',payment_intent:'pi_ours'}}]})},paymentIntents:{retrieve:async()=>({latest_charge:{refunded:state.refunded,amount:799,amount_refunded:state.refunded?799:0}})},refunds:{create:async(params:Record<string,unknown>,options:{idempotencyKey:string})=>{assert.equal(params.amount,799);assert.equal(options.idempotencyKey,'dropfolio-seven-day-in_ours-inpay_ours');state.refundCalls++;state.refunded=true;return{id:'re_ours',status:'succeeded'};}},subscriptions:{cancel:async(_:string,options:unknown)=>{assert.deepEqual(options,{invoice_now:false,prorate:false});state.cancelCalls++;}}} as unknown as Stripe;
 return{state,stripe,subscription};
}
test('early cancellation stops fulfillment, refunds once, and ends renewal; a replay does not refund twice',async()=>{
 const {state,stripe,subscription}=cancellationFixture();await handleClubCancellation(stripe,subscription,200,'price_bronze');assert.equal(state.refundCalls,1);assert.equal(state.cancelCalls,1);assert.deepEqual(state.invoiceWrites[0],{metadata:{dropfolio_fulfillment:'canceled',dropfolio_canceled_at:'200'}});
 await handleClubCancellation(stripe,subscription,999999,'price_bronze');assert.equal(state.refundCalls,1); // original cancellation timestamp remains authoritative
});
test('late/shipped/unowned/non-Bronze cancellations never trigger a refund',async()=>{
 for(const mode of ['late','shipped','unowned','other']){const {state,stripe,subscription}=cancellationFixture();if(mode==='late')subscription.canceled_at=100+SHIPPING_DELAY_SECONDS;if(mode==='shipped')state.shipped=true;if(mode==='unowned')state.owner='attacker';if(mode==='other')subscription.items.data[0].price.id='price_other';if(mode==='unowned')await assert.rejects(handleClubCancellation(stripe,subscription,200,'price_bronze'),/ownership/);else await handleClubCancellation(stripe,subscription,200,'price_bronze');assert.equal(state.refundCalls,0);assert.equal(state.cancelCalls,0);}
});
