import { buySchema } from '@/lib/drops';
import { buyListing } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Buys a single card from the shop at its listed price. The order is pending payment until it's collected. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = buySchema.safeParse(await readJson(request));
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message ?? 'Check your details.' }, { status: 400 });
  try {
    const order = await buyListing(id, input.data);
    return Response.json({ orderId: order.id, amount: order.amount });
  } catch (error) {
    return failure(error, 'The card could not be bought. Please try again.', 'Buying listing failed');
  }
}
