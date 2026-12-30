import { auth } from '@clerk/nextjs/server';
import { onboardingApiGuard } from '@/lib/server/access';
import { recordSuggestion } from '@/lib/server/suggestions';
import { validateSuggestion } from '@/lib/suggestions';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };

export async function POST(request: Request) {
  const denied = await onboardingApiGuard();
  if (denied) return denied;
  if (request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ error: 'Invalid origin.' }, { status: 403, headers });
  // Read a bounded body rather than trusting a client-supplied Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: 'Enter a suggestion.' }, { status: 400, headers });
  let body = '', size = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return Response.json({ error: 'Suggestion is too long.' }, { status: 413, headers });
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch { return Response.json({ error: 'Unable to read suggestion.' }, { status: 400, headers }); }
  let input;
  try { input = validateSuggestion(JSON.parse(body)); }
  catch (error) { return Response.json({ error: error instanceof SyntaxError ? 'Invalid submission.' : (error as Error).message }, { status: 400, headers }); }
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Sign in to suggest a drop.' }, { status: 401, headers });
  try { return Response.json({ count: await recordSuggestion(userId, input) }, { headers }); }
  catch { return Response.json({ error: 'Couldn’t save your suggestion. Please try again.' }, { status: 503, headers }); }
}
