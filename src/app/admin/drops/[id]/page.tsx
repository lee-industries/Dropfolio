import { notFound, redirect } from 'next/navigation';
import { AdminHeader } from '@/components/admin/admin-chrome';
import { DropEditor } from '@/components/admin/drop-editor';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';
import { getDrop } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Edit set' };

export default async function EditDropPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect('/admin/login');
  const detail = await getDrop((await params).id, { includeDraft: true });
  if (!detail) notFound();
  return <>
    <AdminHeader current="sets" defaultLogin={usingDefaultLogin()} />
    <main className="admin"><DropEditor initial={detail} /></main>
  </>;
}
