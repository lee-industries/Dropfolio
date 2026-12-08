import { cookies } from 'next/headers';
import { ADMIN_COOKIE, ADMIN_MAX_AGE, adminToken, credentialsMatch } from '@/lib/server/auth';
import { readJson } from '@/lib/server/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = await readJson(request);
  const ok = typeof body?.user === 'string' && typeof body?.password === 'string' && credentialsMatch(body.user, body.password);
  if (!ok) {
    await new Promise(resolve => setTimeout(resolve, 800)); // slows down guessing
    return Response.json({ error: 'That username or password is not right.' }, { status: 401 });
  }
  (await cookies()).set(ADMIN_COOKIE, adminToken(), { httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.VERCEL), path: '/', maxAge: ADMIN_MAX_AGE });
  return Response.json({ ok: true });
}
