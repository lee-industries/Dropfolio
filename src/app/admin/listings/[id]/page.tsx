import { notFound, redirect } from 'next/navigation';
import { AdminHeader } from '@/components/admin/admin-chrome';
import { ListingEditor } from '@/components/admin/listing-editor';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';
import { getListing, vaultInventory } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Edit listing' };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect('/admin/login');
  const listing = await getListing((await params).id, { admin: true });
  if (!listing) notFound();
  const vault = (await vaultInventory()).find(c => c.id === listing.cardId) ?? null;
  return <>
    <AdminHeader current="listings" defaultLogin={usingDefaultLogin()} />
    <main className="admin"><ListingEditor initial={listing} vault={vault} /></main>
  </>;
}
