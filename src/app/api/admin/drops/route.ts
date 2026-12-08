import { requireAdmin } from '@/lib/server/auth';
import { createDrop } from '@/lib/server/db';
import { failure, readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Creates a draft set. */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return Response.json({ drop: await createDrop(await readJson(request)) }, { status: 201 });
  } catch (error) {
    return failure(error, 'Could not create the set.', 'Creating drop failed');
  }
}
