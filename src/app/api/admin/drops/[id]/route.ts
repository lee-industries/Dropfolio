import { z } from 'zod';
import { requireAdmin } from '@/lib/server/auth';
import { addCards, cancelDrop, endMysteryNow, getDrop, publishDrop, removeCard, updateDrop } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('update'), drop: z.unknown() }),
  z.object({ action: z.literal('add'), cardIds: z.array(z.string().max(80)).min(1).max(200) }),
  z.object({ action: z.literal('remove'), itemId: z.string().max(80) }),
  z.object({ action: z.literal('publish') }),
  z.object({ action: z.literal('cancel') }),
  z.object({ action: z.literal('end-mystery') }),
]);

/** One change to a set: edit its terms, add or remove cards, publish, cancel, or end its mystery window. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const input = actionSchema.safeParse(await readJson(request));
  if (!input.success) return Response.json({ error: 'That change is not valid.' }, { status: 400 });
  try {
    const a = input.data;
    let skipped = 0;
    if (a.action === 'update') await updateDrop(id, a.drop);
    else if (a.action === 'add') skipped = (await addCards(id, a.cardIds)).skipped;
    else if (a.action === 'remove') await removeCard(id, a.itemId);
    else if (a.action === 'publish') await publishDrop(id);
    else if (a.action === 'cancel') await cancelDrop(id);
    else await endMysteryNow(id);
    const detail = await getDrop(id, { includeDraft: true });
    return detail ? Response.json({ ...detail, skipped }) : Response.json({ error: 'That set no longer exists.' }, { status: 404 });
  } catch (error) {
    return failure(error, 'Could not update the set.', 'Updating drop failed');
  }
}
