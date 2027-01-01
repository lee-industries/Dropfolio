import { CLUB_TERMS } from '../src/content/club-terms';
import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import { createBillingService } from '../src/lib/billing-service';
import { dropMembership } from '../src/lib/drop-profile';
import { validateOnboarding } from '../src/lib/onboarding';
import { launchRouteDecision } from '../src/lib/coming-soon';
function fixture(){
 const enrollment={primary_team:'nfl:hou',secondary_team:'nba:hou',termsAccepted:true,termsVersion:CLUB_TERMS.version};
 const state={metadata:{bandwagon_tokens:0,looking_for:'Rockets',stripe_customer_id:'cus_ours'} as Record<string,unknown>,owner:'user_ours',status:'active',subUser:'user_ours',price:'price_bronze',sessions:[] as object[],created:[] as Record<string,unknown>[],session:{id:'cs_ok',mode:'subscription',client_reference_id:'user_ours',metadata:{clerk_user_id:'user_ours',dropfolio_plan:'bronze'},customer:'cus_ours',status:'complete',payment_status:'paid'}};
 const list=(rows:unknown[])=>({async *[Symbol.asyncIterator](){yield* rows;}});
 const stripe={prices:{retrieve:async()=>({id:'price_bronze',active:true,type:'recurring',unit_amount:799,currency:'usd',recurring:{interval:'month',interval_count:1},product:{active:true}})},customers:{retrieve:async()=>({id:'cus_ours',metadata:{clerk_user_id:state.owner}}),create:async()=>({id:'cus_ours'})},subscriptions:{list:()=>list([{id:'sub_ours',created:1,status:state.status,metadata:{clerk_user_id:state.subUser,dropfolio_plan:'bronze'},items:{data:[{price:{id:state.price},quantity:1}]}}])},checkout:{sessions:{list:()=>list(state.sessions),create:async(data:Record<string,unknown>)=>{state.created.push(data);return{id:'cs_created',created:1700000000,url:'https://checkout.stripe.com/test'};},retrieve:async()=>state.session}}} as unknown as Stripe;
 const users={getUser:async()=>({id:'user_ours',firstName:'Test',lastName:null,primaryEmailAddressId:null,emailAddresses:[],publicMetadata:{primary_team:'nfl:hou',secondary_team:'nba:hou'},privateMetadata:{...state.metadata}}),updateUserMetadata:async(_:string,{privateMetadata}:{privateMetadata:Record<string,unknown>})=>{Object.assign(state.metadata,privateMetadata);}};
 return{enrollment,state,service:createBillingService(stripe,users,'price_bronze')};
}
test('only the owned active Bronze price grants membership; sync preserves profile data and handles cancellation/failure',async()=>{
 const {state,service}=fixture();assert.equal((await service.syncMembership('user_ours')).active,true);assert.equal(dropMembership(state.metadata).tier,'Collector’s Club Bronze');assert.equal(state.metadata.bandwagon_tokens,0);assert.equal(state.metadata.looking_for,'Rockets');
 for(const status of ['past_due','unpaid','canceled','incomplete','incomplete_expired','trialing','paused']){state.status=status;assert.equal((await service.syncMembership('user_ours')).active,false);assert.equal(dropMembership(state.metadata).tier,'Rookie');}
 state.status='active';state.price='price_other';assert.equal((await service.syncMembership('user_ours')).active,false);state.price='price_bronze';state.subUser='user_other';assert.equal((await service.syncMembership('user_ours')).active,false);
 state.owner='user_other';await assert.rejects(service.syncMembership('user_ours'),/mismatch/);
});
test('checkout reuses open sessions, avoids duplicate active subscriptions and binds identity and trusted price',async()=>{
 const {enrollment,state,service}=fixture();assert.equal(await service.createBronzeCheckout('user_ours','https://dropfolio.cards'),'https://dropfolio.cards/membership');assert.equal(state.created.length,0);
 state.status='past_due';assert.equal(await service.createBronzeCheckout('user_ours','https://dropfolio.cards'),'https://dropfolio.cards/membership');assert.equal(state.created.length,0);
 state.status='canceled';await service.createBronzeCheckout('user_ours','https://dropfolio.cards',enrollment);const payload=state.created[0];assert.equal(payload.mode,'subscription');assert.equal('shipping_options' in payload,false);assert.deepEqual(payload.line_items,[{price:'price_bronze',quantity:1}]);assert.equal(payload.customer,'cus_ours');assert.equal(payload.client_reference_id,'user_ours');assert.equal((payload.subscription_data as {metadata:Record<string,string>}).metadata.terms_version,CLUB_TERMS.version);
 state.sessions=[{id:'cs_existing',mode:'subscription',metadata:{dropfolio_plan:'bronze',enrollment_fingerprint:(payload.metadata as Record<string,string>).enrollment_fingerprint},client_reference_id:'user_ours',url:'https://checkout.stripe.com/existing'}];assert.equal(await service.createBronzeCheckout('user_ours','https://dropfolio.cards',enrollment),'https://checkout.stripe.com/existing');assert.equal(state.created.length,1);
});
test('return URLs cannot grant Bronze: ownership, paid checkout and live subscription are all verified',async()=>{
 const {state,service}=fixture();state.session.client_reference_id='user_attacker';await assert.rejects(service.resolveCheckout('user_ours','cs_ok'),/belong/);state.session.client_reference_id='user_ours';state.session.customer='cus_other';await assert.rejects(service.resolveCheckout('user_ours','cs_ok'),/mismatch/);state.session.customer='cus_ours';state.session.payment_status='unpaid';assert.equal((await service.resolveCheckout('user_ours','cs_ok')).active,false);state.session.payment_status='paid';state.status='incomplete';assert.equal((await service.resolveCheckout('user_ours','cs_ok')).active,false);state.status='active';assert.equal((await service.resolveCheckout('user_ours','cs_ok')).active,true);
});
test('Stripe SDK rejects forged or modified webhook bodies and launch gate allows only billing endpoints needed',()=>{
 const stripe=new Stripe('sk_test_placeholder'),payload=JSON.stringify({id:'evt_test',type:'invoice.paid'}),secret='whsec_test_placeholder';const signature=stripe.webhooks.generateTestHeaderString({payload,secret});assert.equal(stripe.webhooks.constructEvent(payload,signature,secret).id,'evt_test');assert.throws(()=>stripe.webhooks.constructEvent(payload+' ',signature,secret));assert.throws(()=>stripe.webhooks.constructEvent(payload,signature,'wrong'));
 for(const path of ['/membership','/membership/success','/api/billing/checkout','/api/billing/portal','/api/stripe/webhook'])assert.equal(launchRouteDecision(path,true),'allow');assert.equal(launchRouteDecision('/api/stripe/webhook-extra',true),'unavailable');assert.equal(launchRouteDecision('/drops',true),'redirect');
});
test('onboarding plan selection records intent only and rejects paid-status injection',()=>{
 const input={firstName:'Test',lastName:'',primary_team:'nfl:hou',secondary_team:'nba:hou',plan:'bronze'};
 assert.equal(validateOnboarding(input).plan,'bronze');assert.throws(()=>validateOnboarding({...input,plan:'admin'}),/Choose Rookie/);
 assert.throws(()=>validateOnboarding({...input,membership_tier:'bronze'}),/Unexpected/);
 assert.equal(dropMembership({onboarding_plan:'bronze'}).tier,'Rookie');
});

test('checkout rejects missing consent and cannot change teams once the first paid choice locks',async()=>{
 const {state,service,enrollment}=fixture();state.status='canceled';
 await assert.rejects(service.createBronzeCheckout('user_ours','https://dropfolio.cards'),/Review/);
 await assert.rejects(service.createBronzeCheckout('user_ours','https://dropfolio.cards',{...enrollment,termsAccepted:false}),/accept/);assert.equal(state.created.length,0);
 state.metadata.bronze_teams_locked=true;state.metadata.bronze_team_selection={primary_team:'nfl:hou',secondary_team:'nba:hou'};
 await assert.rejects(service.createBronzeCheckout('user_ours','https://dropfolio.cards',{...enrollment,primary_team:'nfl:nyg'}),/already/);assert.equal(state.created.length,0);
 await service.createBronzeCheckout('user_ours','https://dropfolio.cards',enrollment);assert.equal(state.created.length,1);assert.equal((state.metadata.club_terms_checkout as {version:string}).version,CLUB_TERMS.version);
});
