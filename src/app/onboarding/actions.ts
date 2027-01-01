'use server';
import { verifiedPrimaryEmail } from '@/lib/account-email';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { onboardingState, validateOnboarding, hasCompletedOnboarding, resumableTeamPreferences } from '@/lib/onboarding';
export async function completeOnboarding(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const { userId } = await auth.protect();
  let data;
  try { data = validateOnboarding(input); } catch (error) { return { ok: false, error: (error as Error).message }; }
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    if (!verifiedPrimaryEmail(user)) return { ok: false, error: 'Add and verify your primary email before finishing setup. Refresh onboarding to continue.' };
    const state = onboardingState(user.privateMetadata);
    if (hasCompletedOnboarding(user)) return { ok: true };
    const existing = resumableTeamPreferences(user.publicMetadata);
    // Returning users' saved choices are authoritative during initialization.
    const primary = existing.primary_team ?? data.primary_team;
    const secondary = existing.secondary_team ?? data.secondary_team;
    if (primary === secondary) return { ok: false, error: 'Your saved team and new choice match. Choose a different team.' };
    await client.users.updateUser(userId, { firstName: data.firstName, lastName: data.lastName });
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { primary_team: primary, secondary_team: secondary },
      privateMetadata: { onboarding_plan: data.plan, onboarding_completed: true, bandwagon_tokens: state.tokens, ...(typeof user.privateMetadata.looking_for === 'string' ? {} : { looking_for: data.lookingFor }) },
    });
    revalidatePath('/settings');
    revalidatePath('/onboarding');
    return { ok: true };
  } catch { return { ok: false, error: 'We could not save your profile. Your progress is still here; please try again.' }; }
}
