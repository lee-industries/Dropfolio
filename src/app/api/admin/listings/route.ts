import { z } from 'zod';
import { requireAdmin } from '@/lib/server/auth';
import { createListing } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({ cardId: z.string().min(1).max(80) });

/** Lists a vault card in the shop, hidden until the admin shows it. */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const input = schema.safeParse(await readJson(request));
  if (!input.success) return Response.json({ error: 'Pick a card to list.' }, { status: 400 });
  try {
    return Response.json({ listing: await createListing(input.data.cardId) }, { status: 201 });
  } catch (error) {
    return failure(error, 'Could not list the card.', 'Creating listing failed');
  }
}
