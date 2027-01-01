import { requireOnboardedUser } from '@/lib/server/access';
import { createBronzeCheckout } from '@/lib/server/billing';
export const runtime='nodejs';
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'Invalid origin.'},{status:403});
 const user=await requireOnboardedUser();
 try{const form=await request.formData();const input={primary_team:form.get('primary_team'),secondary_team:form.get('secondary_team'),termsAccepted:form.get('termsAccepted')==='true',termsVersion:form.get('termsVersion')};return Response.redirect(await createBronzeCheckout(user.id,new URL(request.url).origin,input),303);}catch{ return Response.redirect(new URL('/membership?error=checkout',request.url),303); }
}
