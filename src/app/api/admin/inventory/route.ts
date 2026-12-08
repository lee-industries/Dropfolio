import { requireAdmin } from '@/lib/server/auth';
import { vaultInventory } from '@/lib/server/db';
import { failure } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Every vault card, whatever its status, with the set or listing it's in. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return Response.json({ cards: await vaultInventory() });
  } catch (error) {
    return failure(error, 'Could not load the vault.', 'Reading vault failed');
  }
}
