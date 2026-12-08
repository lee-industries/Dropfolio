import { redirect } from 'next/navigation';
import { AdminLogin } from '@/components/admin/login';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin sign-in' };

export default async function LoginPage() {
  if (await isAdmin()) redirect('/admin');
  return <main className="admin-login">
    <a className="logo" href="/"><span className="logo-mark" aria-hidden="true">◆</span>Dropfolio</a>
    <AdminLogin showDefault={usingDefaultLogin() && process.env.NODE_ENV !== 'production'} />
  </main>;
}
