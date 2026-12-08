import { redirect } from 'next/navigation';
import { AdminHeader } from '@/components/admin/admin-chrome';
import { InventoryTable } from '@/components/admin/inventory-table';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';
import { vaultInventory } from '@/lib/server/db';
import type { VaultCard } from '@/lib/vault';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Inventory' };

export default async function InventoryPage() {
  if (!(await isAdmin())) redirect('/admin/login');
  let cards: VaultCard[] = [];
  let error = '';
  try { cards = await vaultInventory(); } catch (e) { error = e instanceof Error ? e.message : 'Could not load the vault.'; }
  return <>
    <AdminHeader current="inventory" defaultLogin={usingDefaultLogin()} />
    <main className="admin">
      <div className="admin-title"><h1>Inventory</h1><p className="muted">Every card in the Cardfolio vault</p></div>
      {error && <p className="notice error">{error}</p>}
      <InventoryTable cards={cards} />
    </main>
  </>;
}
