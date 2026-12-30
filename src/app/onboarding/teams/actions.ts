'use server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { isComingSoon } from '@/lib/coming-soon';
import { validateTeamChoices } from '@/lib/onboarding';

export async function savePrelaunchTeams(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const { userId } = await auth.protect();
  if (!isComingSoon()) return { ok: false, error: 'Prelaunch team editing has closed. Team changes will require bandwagon tokens when available.' };
  let teams;
  try { teams = validateTeamChoices(input); }
  catch (error) { return { ok: false, error: (error as Error).message }; }
  try {
    // Merge only the two favorite fields. Never change onboarding completion,
    // profile details, suggestion counts, or the user's bandwagon token balance.
    await (await clerkClient()).users.updateUserMetadata(userId, { publicMetadata: teams });
    revalidatePath('/coming-soon');
    revalidatePath('/onboarding');
    revalidatePath('/settings');
    return { ok: true };
  } catch { return { ok: false, error: 'Could not save your favorite teams. Please try again.' }; }
}
