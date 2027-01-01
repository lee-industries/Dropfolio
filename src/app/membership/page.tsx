import { ClubEnrollmentForm } from '@/components/club-enrollment-form';
import { readPreferences } from '@/lib/user-preferences';
import { SupportContact } from '@/components/support-contact';
import Link from 'next/link';
import { requireOnboardedUser } from '@/lib/server/access';
import { bronzePrice,syncMembership } from '@/lib/server/billing';
import { formatPrice } from '@/lib/catalog';
import { SiteHeader,SiteFooter } from '@/components/site-chrome';
export const dynamic='force-dynamic';
export default async function MembershipPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await requireOnboardedUser(),query=await searchParams;
 let membership,price;try{[membership,price]=await Promise.all([syncMembership(user.id),bronzePrice()]);}catch{}
 return <><SiteHeader/><main className="profile-shell"><p className="eyebrow">Your app subscription</p><h1>Collector’s Club</h1>{query.checkout==='canceled'&&<p className="notice">Checkout canceled. Your account is still available; you can continue as a Rookie or try Bronze again.</p>}{query.error&&<p className="notice error">Checkout or billing could not open. Review your teams and accept the current terms, then try again. If this continues, use the support contact below.</p>}
 {!membership||!price?<p className="notice error">We couldn’t verify billing right now. Please refresh before making changes.</p>:<section className="profile-panel"><h2>{membership.active?'You’re in Collector’s Club Bronze.':'Start free. Upgrade when you’re ready.'}</h2><p>Rookie is free. Collector’s Club Bronze includes three cards selected around your team, mailed monthly with free shipping.</p><p className="lead">{formatPrice({amount:price.unit_amount!,currency:price.currency})} / month</p>{membership.needsAttention&&<p className="notice warn">An existing subscription needs attention. Resolve its payment or status in billing before starting another subscription.</p>}{membership.active||membership.needsAttention?<form action="/api/billing/portal" method="post"><button className="button">Manage subscription & billing ↗</button></form>:<><ClubEnrollmentForm preferences={readPreferences(user.publicMetadata)} locked={user.privateMetadata.bronze_teams_locked===true}/>{membership.customerId&&<form action="/api/billing/portal" method="post"><button className="button ghost">Manage existing billing</button></form>}</>}<p className="fine">Recurring monthly billing. Cards ship seven days after each charge. Cancel before that window closes for a refund and to stop that shipment; shipped cards are nonrefundable.</p></section>}
 <Link className="button ghost" href="/settings">{membership?.active?'Back to settings':'Continue as Rookie'}</Link><SupportContact /></main><SiteFooter/></>;
}
