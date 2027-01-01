import { requireOnboardedUser } from '@/lib/server/access';
import { createBronzeCheckout } from '@/lib/server/billing';
export const runtime='nodejs';
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'Invalid origin.'},{status:403});
 const user=await requireOnboardedUser();
 try{return Response.redirect(await createBronzeCheckout(user.id,new URL(request.url).origin),303);}catch{ return Response.redirect(new URL('/membership?error=checkout',request.url),303); }
}
