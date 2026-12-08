import { pullSchema } from '@/lib/drops';
import { pullMystery } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Buys one mystery pull and reveals the card. The order is pending payment until it's collected. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = pullSchema.safeParse(await readJson(request));
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message ?? 'Check your details.' }, { status: 400 });
  try {
    const { order, card } = await pullMystery(id, input.data);
    return Response.json({ orderId: order.id, amount: order.amount, card });
  } catch (error) {
    return failure(error, 'That pull could not be completed. Please try again.', 'Mystery pull failed');
  }
}
