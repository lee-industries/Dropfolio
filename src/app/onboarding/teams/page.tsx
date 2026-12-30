import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { isComingSoon } from '@/lib/coming-soon';
import { getSignedInUser } from '@/lib/server/access';
import { resumableTeamPreferences, onboardingState } from '@/lib/onboarding';
import { lookingFor } from '@/lib/drop-profile';
import { ProfileWizard } from '@/components/profile-wizard';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';

export const dynamic = 'force-dynamic';
export default async function EditLaunchTeamsPage() {
  const { userId } = await auth.protect();
  if (!isComingSoon()) redirect('/onboarding');
  const user = await getSignedInUser(userId);
  return <><SiteHeader /><main className="profile-shell"><ProfileWizard editTeams completionUrl="/coming-soon" firstName={user.firstName ?? ''} lastName={user.lastName ?? ''} lookingFor={lookingFor(user.privateMetadata)} tokens={onboardingState(user.privateMetadata).tokens} preferences={resumableTeamPreferences(user.publicMetadata)} /></main><SiteFooter /></>;
}
