import { z } from 'zod';
import { ORDER_STATUSES } from '@/lib/drops';
import { requireAdmin } from '@/lib/server/auth';
import { setOrderStatus } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({ status: z.enum(ORDER_STATUSES as [string, ...string[]]) });

/** Moves an order along: pending payment → paid → shipped (or cancelled). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const input = schema.safeParse(await readJson(request));
  if (!input.success) return Response.json({ error: 'Pick a valid status.' }, { status: 400 });
  try {
    await setOrderStatus(id, input.data.status as Parameters<typeof setOrderStatus>[1]);
    return Response.json({ ok: true });
  } catch (error) {
    return failure(error, 'Could not update the order.', 'Updating order failed');
  }
}
