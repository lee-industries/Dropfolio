import 'server-only';
import { onboardingState } from '../onboarding';
export class TeamsLockedError extends Error {}
import { auth, clerkClient } from '@clerk/nextjs/server';
import { readPreferences, validatePreferencePatch } from '../user-preferences';

export async function getMyPreferences() {
  const { userId } = await auth();
  if (!userId) throw new Error('Authentication required.');
  const user = await (await clerkClient()).users.getUser(userId);
  return readPreferences(user.publicMetadata);
}
export async function updateMyPreferences(input: unknown) {
  const { userId } = await auth();
  if (!userId) throw new Error('Authentication required.');
  const client = await clerkClient();
  const existing = await client.users.getUser(userId);
  if (onboardingState(existing.privateMetadata).complete) throw new TeamsLockedError('Team changes are not available yet.');
  const patch = validatePreferencePatch(input);
  // Clerk merges these keys. Null clears a key; normalized reads return null for absent keys.
  // Omitted preferences and all unrelated metadata remain unchanged, without a read/write race.
  const user = await (await clerkClient()).users.updateUserMetadata(userId, { publicMetadata: patch });
  return readPreferences(user.publicMetadata);
}
