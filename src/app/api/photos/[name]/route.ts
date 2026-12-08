import { isAdmin } from '@/lib/server/auth';
import { isPublicPhoto } from '@/lib/server/db';
import { PHOTO_NAME, photoContentType, readPhoto } from '@/lib/server/photos';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Card photos. Visitors only get photos of cards in published sets; the rest of the vault stays private.
 * The admin can see every vault photo while curating.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!PHOTO_NAME.test(name)) return new Response('Not found', { status: 404 });
  try {
    const admin = await isAdmin();
    if (!admin && !(await isPublicPhoto(name))) return new Response('Not found', { status: 404 });
    const body = await readPhoto(name);
    if (!body) return new Response('Not found', { status: 404 });
    return new Response(body, { headers: { 'Content-Type': photoContentType(name), 'Cache-Control': `${admin ? 'private' : 'public'}, max-age=86400`, 'X-Content-Type-Options': 'nosniff' } });
  } catch (error) {
    console.error('Reading photo failed', error);
    return new Response('Not found', { status: 404 });
  }
}
