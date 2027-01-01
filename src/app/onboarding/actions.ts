'use server';
import { isComingSoon } from '@/lib/coming-soon';
import { verifiedPrimaryEmail } from '@/lib/account-email';
import { CLUB_TERMS } from '@/content/club-terms';
import { validateTermsAcceptance } from '@/lib/club-enrollment';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { validateOnboarding, hasCompletedOnboarding, resumableTeamPreferences } from '@/lib/onboarding';
export async function completeOnboarding(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const { userId } = await auth.protect();
  let data;
  try { data = validateOnboarding(input);validateTermsAcceptance(data);if(!CLUB_TERMS.published)throw Error('Terms are not published yet.'); } catch (error) { return { ok: false, error: (error as Error).message }; }
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    if (!verifiedPrimaryEmail(user)) return { ok: false, error: 'Add and verify your primary email before finishing setup. Refresh onboarding to continue.' };
    if (hasCompletedOnboarding(user)) return { ok: true };
    const existing = resumableTeamPreferences(user.publicMetadata);
    // Returning users' saved choices are authoritative during initialization.
    const primary = existing.primary_team ?? data.primary_team;
    const secondary = existing.secondary_team ?? data.secondary_team;
    if (primary === secondary) return { ok: false, error: 'Your saved team and new choice match. Choose a different team.' };
    await client.users.updateUser(userId, { firstName: data.firstName, lastName: data.lastName });
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { primary_team: primary, secondary_team: secondary },
      privateMetadata: { ...(data.username === undefined ? {} : {collector_username:data.username}), club_terms_signup:{version:CLUB_TERMS.version,accepted_at:new Date().toISOString()}, onboarding_plan: isComingSoon() ? 'rookie' : data.plan, onboarding_completed: true, looking_for: data.lookingFor },
    });
    revalidatePath('/settings');
    revalidatePath('/onboarding');
    return { ok: true };
  } catch { return { ok: false, error: 'We could not save your profile. Your progress is still here; please try again.' }; }
}
