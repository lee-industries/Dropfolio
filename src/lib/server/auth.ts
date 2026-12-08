/**
 * Admin sign-in: a single hardcoded account, overridable with ADMIN_USER / ADMIN_PASSWORD.
 * Deliberately light for now (one shared login, a signed cookie, no user table); replace with real auth before
 * opening the admin to more than one person.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { DEFAULT_PASSWORD, DEFAULT_USER } from '../admin-defaults';

export { DEFAULT_PASSWORD, DEFAULT_USER };
export const ADMIN_COOKIE = 'dropfolio_admin';
export const ADMIN_MAX_AGE = 60 * 60 * 24 * 7; // a week

const user = () => process.env.ADMIN_USER || DEFAULT_USER;
const password = () => process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
/** True while the built-in example login is in use, so the admin can show a warning. */
export const usingDefaultLogin = () => !process.env.ADMIN_PASSWORD;

// The session is derived from the credentials, so changing them signs every admin out.
export const adminToken = () => createHmac('sha256', password()).update(`dropfolio-admin-v1:${user()}`).digest('hex');

const digest = (value: string) => createHmac('sha256', 'dropfolio-compare').update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

export const credentialsMatch = (u: string, p: string) => same(u.trim(), user()) && same(p, password());

export async function isAdmin(): Promise<boolean> {
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  return Boolean(value) && same(value!, adminToken());
}

/** Use at the top of every admin API route: a 401 response when the caller isn't signed in. */
export async function requireAdmin(): Promise<Response | null> {
  return (await isAdmin()) ? null : Response.json({ error: 'Please sign in to the admin again.' }, { status: 401 });
}
