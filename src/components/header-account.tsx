import { dropMembership } from '@/lib/drop-profile';
import { auth } from '@clerk/nextjs/server';
import { getSignedInUser } from '@/lib/server/access';
import { readPreferences } from '@/lib/user-preferences';
import { hasCompletedOnboarding } from '@/lib/onboarding';
import { DropfolioUserButton } from './clerk-profile';
import { SiteNavigation } from './site-navigation';

export async function HeaderAccount({ comingSoon = false }: { comingSoon?: boolean }) {
  const { userId } = await auth();
  if (!userId) return <SiteNavigation comingSoon={comingSoon} preferences={null} />;
  const user = await getSignedInUser(userId);
  return <SiteNavigation membershipTier={dropMembership(user.privateMetadata).tier} comingSoon={comingSoon} preferences={readPreferences(user.publicMetadata)} complete={hasCompletedOnboarding(user)} avatar={<DropfolioUserButton showBilling={!comingSoon} />} />;
}
