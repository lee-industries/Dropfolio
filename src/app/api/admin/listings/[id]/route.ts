import { z } from 'zod';
import { requireAdmin } from '@/lib/server/auth';
import { setListingStatus, updateListing } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('update'), listing: z.unknown() }),
  z.object({ action: z.literal('status'), status: z.enum(['active', 'hidden', 'removed']) }),
]);

/** Edits a listing's copy and price, or shows, hides or removes it. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const input = actionSchema.safeParse(await readJson(request));
  if (!input.success) return Response.json({ error: 'That change is not valid.' }, { status: 400 });
  try {
    const a = input.data;
    const listing = a.action === 'update' ? await updateListing(id, a.listing as Parameters<typeof updateListing>[1]) : await setListingStatus(id, a.status);
    return Response.json({ listing });
  } catch (error) {
    return failure(error, 'Could not update the listing.', 'Updating listing failed');
  }
}
