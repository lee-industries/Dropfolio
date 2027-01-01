import { verifiedPrimaryEmail } from '@/lib/account-email';
import { OnboardingEmail } from '@/components/onboarding-email';
import { bronzePrice } from '@/lib/server/billing';
import { formatPrice } from '@/lib/catalog';
import { isComingSoon } from '@/lib/coming-soon';
import { lookingFor } from '@/lib/drop-profile';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { hasCompletedOnboarding, resumableTeamPreferences } from '@/lib/onboarding';
import { ProfileWizard } from '@/components/profile-wizard';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
export const dynamic = 'force-dynamic';
export default async function OnboardingPage() {
  const { userId } = await auth.protect();
  const user = await (await clerkClient()).users.getUser(userId);
  const email = verifiedPrimaryEmail(user);
  if (!email) return <><SiteHeader /><main className="profile-shell"><OnboardingEmail initialEmail={user.emailAddresses.find(address => address.id === user.primaryEmailAddressId)?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? ''} /></main><SiteFooter /></>;
  const comingSoon = isComingSoon();
  const completionUrl = comingSoon ? '/coming-soon' : '/settings';
  if (hasCompletedOnboarding(user)) redirect(completionUrl);
  let bronzePriceLabel:string|null=null;try{if(!comingSoon){const price=await bronzePrice();bronzePriceLabel=formatPrice({amount:price.unit_amount!,currency:price.currency});}}catch{}
  return <><SiteHeader /><main className="profile-shell"><ProfileWizard username={typeof user.privateMetadata.collector_username === 'string' ? user.privateMetadata.collector_username : user.username ?? ''} comingSoon={comingSoon} email={email} bronzePriceLabel={bronzePriceLabel} completionUrl={completionUrl} lookingFor={lookingFor(user.privateMetadata)} firstName={user.firstName ?? ''} lastName={user.lastName ?? ''} preferences={resumableTeamPreferences(user.publicMetadata)} /></main><SiteFooter /></>;
}
