import { requireOnboardedUser } from '@/lib/server/access';
import { billingStripe,customerFor } from '@/lib/server/billing';
export const runtime='nodejs';
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'Invalid origin.'},{status:403});
 const user=await requireOnboardedUser();
 try{const customer=await customerFor(user.id),session=await billingStripe().billingPortal.sessions.create({customer,...(process.env.STRIPE_BILLING_PORTAL_CONFIG_ID?{configuration:process.env.STRIPE_BILLING_PORTAL_CONFIG_ID}:{}),return_url:new URL('/membership',request.url).href});return Response.redirect(session.url,303);}catch{return Response.redirect(new URL('/membership?error=portal',request.url),303);}
}
