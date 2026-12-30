import { onboardingApiGuard } from '@/lib/server/access';
import { getMyPreferences, updateMyPreferences, TeamsLockedError } from '@/lib/server/user-preferences';
import { validatePreferencePatch } from '@/lib/user-preferences';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };
export async function GET() {
  const denied = await onboardingApiGuard();
  if (denied) return denied;
  try { return Response.json(await getMyPreferences(), { headers }); }
  catch { return Response.json({ error: 'Unable to read preferences.' }, { status: 503, headers }); }
}
export async function PATCH(request: Request) {
  const denied = await onboardingApiGuard();
  if (denied) return denied;
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Invalid origin.' }, { status: 403, headers });
  let patch;
  try { patch = validatePreferencePatch(await request.json()); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Invalid preferences.' }, { status: 400, headers }); }
  try { return Response.json(await updateMyPreferences(patch), { headers }); }
  catch (error) { return Response.json({ error: error instanceof TeamsLockedError ? error.message : 'Unable to update preferences.' }, { status: error instanceof TeamsLockedError ? 409 : 503, headers }); }
}
