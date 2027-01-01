import { SupportContact } from '@/components/support-contact';
import Link from 'next/link';
import { requireOnboardedUser } from '@/lib/server/access';
import { resolveCheckout } from '@/lib/server/billing';
import { SiteHeader,SiteFooter } from '@/components/site-chrome';
export const dynamic='force-dynamic';
export default async function SuccessPage({searchParams}:{searchParams:Promise<{session_id?:string}>}){
 const user=await requireOnboardedUser(),{session_id}=await searchParams;let active=false,error=false;
 try{if(!session_id)throw Error();active=(await resolveCheckout(user.id,session_id)).active;}catch{error=true;}
 return <><SiteHeader/><main className="profile-shell"><p className="eyebrow">Collector’s Club / Confirmation</p><h1>{active?'Welcome to Bronze.':'Confirming your subscription'}</h1><section className="profile-panel"><p>{active?'Your payment is verified and your account is linked to Collector’s Club Bronze. Your three-card monthly drops include free shipping.':error?'We couldn’t verify this checkout for your account. Check your membership before trying another purchase.':'Payment confirmation is still pending. Your account stays Rookie until Stripe confirms your active subscription.'}</p>{!active&&session_id&&!error&&<Link className="button ghost" href={'/membership/success?session_id='+encodeURIComponent(session_id)}>Check again</Link>}<Link className="button" href={active?'/settings':'/membership'}>{active?'View your membership':'Check membership status'}</Link></section><SupportContact /></main><SiteFooter/></>;
}
