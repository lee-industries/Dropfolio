import { isComingSoon } from '@/lib/coming-soon';
import { auth } from '@clerk/nextjs/server';
import { syncMembership } from '@/lib/server/billing';
import { MonthlySubscriptionExplainer } from './monthly-subscription-explainer';

export async function HomeCollectorsClub() {
  const comingSoon = isComingSoon();
  try {
    const { userId } = await auth();
    if (!userId) return <MonthlySubscriptionExplainer comingSoon={comingSoon} membership="guest" />;
    const membership = await syncMembership(userId);
    return <MonthlySubscriptionExplainer comingSoon={comingSoon} membership={membership.active ? 'bronze' : membership.needsAttention ? 'attention' : 'rookie'} />;
  } catch {
    return <MonthlySubscriptionExplainer comingSoon={comingSoon} membership="unavailable" />;
  }
}
