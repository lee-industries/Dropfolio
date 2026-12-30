'use server';
import { clerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { requireOnboardedUser } from '@/lib/server/access';
import { validateLookingFor } from '@/lib/drop-profile';
export async function saveLookingFor(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const user = await requireOnboardedUser();
  let note;
  try { note = validateLookingFor(input); } catch (error) { return { ok: false, error: (error as Error).message }; }
  try {
    await (await clerkClient()).users.updateUserMetadata(user.id, { privateMetadata: { looking_for: note } });
    revalidatePath('/settings'); revalidatePath('/drops');
    return { ok: true };
  } catch { return { ok: false, error: 'Unable to save your collecting note. Please try again.' }; }
}
