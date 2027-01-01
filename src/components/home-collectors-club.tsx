import { auth } from '@clerk/nextjs/server';
import { syncMembership } from '@/lib/server/billing';
import { MonthlySubscriptionExplainer } from './monthly-subscription-explainer';

export async function HomeCollectorsClub() {
  try {
    const { userId } = await auth();
    if (!userId) return <MonthlySubscriptionExplainer membership="guest" />;
    const membership = await syncMembership(userId);
    return <MonthlySubscriptionExplainer membership={membership.active ? 'bronze' : membership.needsAttention ? 'attention' : 'rookie'} />;
  } catch {
    return <MonthlySubscriptionExplainer membership="unavailable" />;
  }
}
