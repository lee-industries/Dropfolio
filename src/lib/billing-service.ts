import { createHash } from 'node:crypto';
import { CLUB_TERMS } from '../content/club-terms';
import { validateEnrollment } from './club-enrollment';
import { validateTeamChoices } from './onboarding';
import type Stripe from 'stripe';
import { billingOwner, verifiedBronze } from './billing';
type BillingUser = { id:string; privateMetadata:Record<string,unknown>; publicMetadata?:Record<string,unknown>; firstName:string|null; lastName:string|null; primaryEmailAddressId:string|null; emailAddresses:{id:string;emailAddress:string}[] };
type Users = { getUser:(id:string)=>Promise<BillingUser>; updateUserMetadata:(id:string,data:{privateMetadata:Record<string,unknown>;publicMetadata?:Record<string,unknown>})=>Promise<unknown> };
export function createBillingService(stripe:Stripe,users:Users,priceId:string,termsPublished=CLUB_TERMS.published) {
async function bronzePrice() {
  const price=await stripe.prices.retrieve(priceId,{expand:['product']});
  if(!price.active||price.type!=='recurring'||price.recurring?.interval!=='month'||price.recurring.interval_count!==1||price.unit_amount==null||price.unit_amount<=0||typeof price.product==='string'||price.product.deleted||!price.product.active)throw Error('Bronze price is unavailable.');
  return price;
}
async function customerFor(userId:string) {
  const client={users},user=await users.getUser(userId);
  let id=typeof user.privateMetadata.stripe_customer_id==='string'?user.privateMetadata.stripe_customer_id:null;
  if(id){if(!billingOwner(await stripe.customers.retrieve(id),userId))throw Error('Billing account needs review.');return id;}
  const customer=await stripe.customers.create({metadata:{clerk_user_id:userId},email:user.emailAddresses.find(email=>email.id===user.primaryEmailAddressId)?.emailAddress,name:[user.firstName,user.lastName].filter(Boolean).join(' ')},{idempotencyKey:`dropfolio-customer-${userId}`});
  id=customer.id;await client.users.updateUserMetadata(userId,{privateMetadata:{stripe_customer_id:id}});return id;
}
async function syncMembership(userId:string,customerId?:string) {
  const client={users},user=await users.getUser(userId);
  const id=customerId??(typeof user.privateMetadata.stripe_customer_id==='string'?user.privateMetadata.stripe_customer_id:null);
  if(!id)return {tier:'Rookie',active:false,customerId:null,subscriptionId:null};
  if(!billingOwner(await stripe.customers.retrieve(id),userId))throw Error('Billing account mismatch.');
  const subscriptions:Stripe.Subscription[]=[];
  for await(const sub of stripe.subscriptions.list({customer:id,status:'all',limit:100}))subscriptions.push(sub);
  const active=verifiedBronze(subscriptions,priceId,userId);
  const relevant=active??subscriptions.filter(sub=>sub.metadata.clerk_user_id===userId&&sub.metadata.dropfolio_plan==='bronze').sort((a,b)=>b.created-a.created)[0];
  const patch:Record<string,unknown>={stripe_customer_id:id,stripe_subscription_id:relevant?.id??null,stripe_subscription_status:relevant?.status??'none',membership_tier:active?'bronze':'rookie'};
  if(active&&!user.privateMetadata.bronze_teams_locked){
    const raw=active.metadata.primary_team&&active.metadata.secondary_team?active.metadata:user.publicMetadata;
    if(raw){const teams=validateTeamChoices({primary_team:raw.primary_team,secondary_team:raw.secondary_team});
      patch.bronze_teams_locked=true;patch.bronze_team_selection=teams;
      if(active.metadata.terms_version)patch.club_terms_subscription={version:active.metadata.terms_version,confirmed_at:new Date(active.created*1000).toISOString(),subscription_id:active.id};
      await users.updateUserMetadata(userId,{publicMetadata:teams,privateMetadata:patch});
      return {tier:'Collector’s Club Bronze',active:true,customerId:id,subscriptionId:active.id,needsAttention:false};
    }
  }
  if(Object.entries(patch).some(([key,value])=>user.privateMetadata[key]!==value))await client.users.updateUserMetadata(userId,{privateMetadata:patch});
  return {tier:active?'Collector’s Club Bronze':'Rookie',active:Boolean(active),customerId:id,subscriptionId:relevant?.id??null,needsAttention:Boolean(relevant&&!['active','canceled','incomplete_expired'].includes(relevant.status))};
}
async function createBronzeCheckout(userId:string,origin:string,input?:unknown) {
  const membership=await syncMembership(userId);
  if(membership.active||membership.needsAttention)return origin+'/membership';
  if(!termsPublished)throw Error('Collector’s Club terms are not published yet.');
  const enrollment=validateEnrollment(input),user=await users.getUser(userId);
  if(user.privateMetadata.bronze_teams_locked){
    const saved=(user.privateMetadata.bronze_team_selection??user.publicMetadata) as Record<string,unknown>|undefined;
    if(saved?.primary_team!==enrollment.primary_team||saved?.secondary_team!==enrollment.secondary_team)throw Error('Your subscription teams have already been confirmed.');
  }
  const price=await bronzePrice(),customer=await customerFor(userId);
  const fingerprint=createHash('sha256').update(JSON.stringify([origin,price.id,enrollment])).digest('hex').slice(0,32);
  for await(const session of stripe.checkout.sessions.list({customer,status:'open',limit:100})){
    if(session.mode!=='subscription'||session.metadata?.dropfolio_plan!=='bronze'||session.client_reference_id!==userId)continue;
    if(session.metadata.enrollment_fingerprint===fingerprint&&session.url)return session.url;
    await stripe.checkout.sessions.expire(session.id);
  }
  const metadata={clerk_user_id:userId,dropfolio_plan:'bronze',primary_team:enrollment.primary_team,secondary_team:enrollment.secondary_team,terms_version:enrollment.termsVersion,enrollment_fingerprint:fingerprint};
  const session=await stripe.checkout.sessions.create({mode:'subscription',customer,client_reference_id:userId,line_items:[{price:price.id,quantity:1}],allowed_payment_method_types:['card'],shipping_address_collection:{allowed_countries:['US']},customer_update:{shipping:'auto',name:'auto'},metadata,subscription_data:{metadata},success_url:origin+'/membership/success?session_id={CHECKOUT_SESSION_ID}',cancel_url:origin+'/membership?checkout=canceled'},{idempotencyKey:`dropfolio-bronze-${userId}-${fingerprint}-${Math.floor(Date.now()/3600000)}`});
  if(!session.url)throw Error('Checkout unavailable.');
  await users.updateUserMetadata(userId,{privateMetadata:{club_terms_checkout:{version:enrollment.termsVersion,accepted_at:new Date((session.created??Math.floor(Date.now()/1000))*1000).toISOString(),session_id:session.id}}});
  return session.url;
}
async function resolveCheckout(userId:string,sessionId:string) {
  if(!/^cs_[a-zA-Z0-9_]+$/.test(sessionId))throw Error('Invalid checkout reference.');
  const session=await stripe.checkout.sessions.retrieve(sessionId);
  if(session.mode!=='subscription'||session.client_reference_id!==userId||session.metadata?.clerk_user_id!==userId||session.metadata.dropfolio_plan!=='bronze'||typeof session.customer!=='string')throw Error('Checkout does not belong to this account.');
  const customer=await customerFor(userId);if(session.customer!==customer)throw Error('Customer mismatch.');
  if(session.status!=='complete'||session.payment_status!=='paid')return {active:false};
  return syncMembership(userId,customer);
}

return {bronzePrice,customerFor,syncMembership,createBronzeCheckout,resolveCheckout};
}
