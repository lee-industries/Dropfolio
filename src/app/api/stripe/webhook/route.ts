import { handleClubCancellation } from '@/lib/club-cancellation';
import { bronzePriceId } from '@/lib/server/billing';
import { BILLING_EVENTS } from '@/lib/billing';
import { billingStripe,syncMembership } from '@/lib/server/billing';
export const runtime='nodejs';
export async function POST(request:Request){
 const secret=process.env.STRIPE_WEBHOOK_SECRET,signature=request.headers.get('stripe-signature');
 if(!secret)return Response.json({error:'Webhook not configured.'},{status:503});
 if(!signature)return Response.json({error:'Signature required.'},{status:400});
 const stripe=billingStripe();let event;
 try{event=stripe.webhooks.constructEvent(await request.text(),signature,secret);}catch{return Response.json({error:'Invalid signature.'},{status:400});}
 if(!BILLING_EVENTS.includes(event.type))return Response.json({received:true});
 try{const object=event.data.object as unknown as {customer?:string;id?:string};
 if(event.type.startsWith('customer.subscription.')&&object.id){const current=await stripe.subscriptions.retrieve(object.id);await handleClubCancellation(stripe,current,event.created,bronzePriceId());}
 if(typeof object.customer==='string'){const customer=await stripe.customers.retrieve(object.customer);if(!customer.deleted&&customer.metadata.clerk_user_id)await syncMembership(customer.metadata.clerk_user_id,customer.id);}
 return Response.json({received:true});}catch{return Response.json({error:'Membership sync failed; retry delivery.'},{status:500});}
}
