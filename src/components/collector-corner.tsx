import { auth } from '@clerk/nextjs/server';
import { getSignedInUser } from '@/lib/server/access';
import { readSuggestionCount } from '@/lib/suggestions';
import { hasCompletedOnboarding } from '@/lib/onboarding';
import { CollectorCornerView } from './collector-corner-view';

export async function CollectorCorner() {
  const { userId } = await auth();
  if (!userId) return <CollectorCornerView locked />;
  const user = await getSignedInUser(userId);
  return <CollectorCornerView key={userId} locked={false} initialCount={readSuggestionCount(user.privateMetadata)} needsOnboarding={!hasCompletedOnboarding(user)} />;
}
