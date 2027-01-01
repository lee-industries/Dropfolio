import { dropMembership } from '@/lib/drop-profile';
import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { isComingSoon, launchArtwork, LAUNCH_DATE } from '@/lib/coming-soon';
import { getSignedInUser } from '@/lib/server/access';
import { hasCompletedOnboarding, resumableTeamPreferences } from '@/lib/onboarding';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { ComingSoonView } from '@/components/coming-soon-view';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: `Launching ${LAUNCH_DATE.label}`,
  description: 'Monthly sports-card drops launch February 1, 2027. Subscribe for a custom three-card set built around your favorite team, mailed monthly for a flat fee. Create your profile now and catch Tuesday Whatnot auctions with $1 starting bids.',
};

export default async function ComingSoonPage() {
  if (!isComingSoon()) redirect('/');
  const { userId } = await auth();
  const user = userId ? await getSignedInUser(userId) : null;
  const state = !user ? 'guest' : hasCompletedOnboarding(user) ? 'complete' : 'incomplete';
  const favorites = user ? resumableTeamPreferences(user.publicMetadata) : null;
  return <><SiteHeader /><ComingSoonView membership={!user ? 'guest' : dropMembership(user.privateMetadata).tier === 'Collector’s Club Bronze' ? 'bronze' : 'rookie'} state={state} favorites={favorites} artwork={launchArtwork()} /><SiteFooter /></>;
}
