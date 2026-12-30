import 'server-only';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { hasCompletedOnboarding } from '../onboarding';

// Request-scoped only: never cache a user's authorization between requests.
export const getSignedInUser = cache(async (userId: string) => (await clerkClient()).users.getUser(userId));
export async function requireOnboardedUser() {
  const { userId } = await auth.protect();
  const user = await getSignedInUser(userId);
  if (!hasCompletedOnboarding(user)) redirect('/onboarding');
  return user;
}
export async function onboardingApiGuard() {
  const { userId } = await auth();
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!userId) return Response.json({ error: 'Authentication required.' }, { status: 401, headers });
  try {
    if (!hasCompletedOnboarding(await getSignedInUser(userId))) return Response.json({ error: 'Complete onboarding to continue.', onboardingUrl: '/onboarding' }, { status: 403, headers });
  } catch { return Response.json({ error: 'Unable to verify account access.' }, { status: 503, headers }); }
  return null;
}
