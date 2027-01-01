'use server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { isComingSoon } from '@/lib/coming-soon';
import { validateTeamChoices } from '@/lib/onboarding';

export async function savePrelaunchTeams(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const { userId } = await auth.protect();
  if (!isComingSoon()) return { ok: false, error: 'Team editing is not available here. Confirm your teams when joining Collector’s Club.' };
  let teams;
  try { teams = validateTeamChoices(input); }
  catch (error) { return { ok: false, error: (error as Error).message }; }
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    if (user.privateMetadata.bronze_teams_locked === true) return { ok: false, error: 'Your Collector’s Club teams are already confirmed.' };
    // Merge only the two favorite fields. Never change onboarding completion,
    // profile details or unrelated saved preferences.
    await client.users.updateUserMetadata(userId, { publicMetadata: teams });
    revalidatePath('/coming-soon');
    revalidatePath('/onboarding');
    revalidatePath('/settings');
    return { ok: true };
  } catch { return { ok: false, error: 'Could not save your favorite teams. Please try again.' }; }
}
