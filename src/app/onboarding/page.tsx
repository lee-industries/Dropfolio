import { isComingSoon } from '@/lib/coming-soon';
import { lookingFor } from '@/lib/drop-profile';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { onboardingState, hasCompletedOnboarding, resumableTeamPreferences } from '@/lib/onboarding';
import { ProfileWizard } from '@/components/profile-wizard';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
export const dynamic = 'force-dynamic';
export default async function OnboardingPage() {
  const { userId } = await auth.protect();
  const user = await (await clerkClient()).users.getUser(userId);
  const state = onboardingState(user.privateMetadata);
  const completionUrl = isComingSoon() ? '/coming-soon' : '/settings';
  if (hasCompletedOnboarding(user)) redirect(completionUrl);
  return <><SiteHeader /><main className="profile-shell"><ProfileWizard completionUrl={completionUrl} lookingFor={lookingFor(user.privateMetadata)} firstName={user.firstName ?? ''} lastName={user.lastName ?? ''} preferences={resumableTeamPreferences(user.publicMetadata)} tokens={state.tokens} /></main><SiteFooter /></>;
}
