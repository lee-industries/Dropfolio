import { redirect } from 'next/navigation';
import { AdminHeader } from '@/components/admin/admin-chrome';
import { OrderStatusSelect } from '@/components/admin/order-status';
import { money$, ORDER_KIND_LABEL, type Order } from '@/lib/drops';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';
import { listOrders } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Orders' };

export default async function OrdersPage() {
  if (!(await isAdmin())) redirect('/admin/login');
  let orders: Order[] = [];
  let error = '';
  try { orders = await listOrders(); } catch (e) { error = e instanceof Error ? e.message : 'Could not load orders.'; }
  const owed = orders.filter(o => o.status === 'pending_payment').reduce((n, o) => n + o.amount, 0);

  return <>
    <AdminHeader current="orders" defaultLogin={usingDefaultLogin()} />
    <main className="admin">
      <div className="admin-title"><h1>Orders</h1>{owed > 0 && <p className="muted">{money$(owed)} waiting for payment</p>}</div>
      {error && <p className="notice error">{error}</p>}
      <p className="fine">Set purchases, single cards and mystery pulls land here as <em>Pending payment</em>. Collect payment, then mark them paid and shipped. Cards are already marked Sold in the vault.</p>
      {orders.length ? <table className="table">
        <thead><tr><th>Order</th><th>Customer</th><th>Item</th><th>Cards</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>{orders.map(o => <tr key={o.id}>
          <td><strong>{ORDER_KIND_LABEL[o.kind]}</strong><br /><span className="muted mono">{o.id}</span><br /><span className="muted">{new Date(o.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span></td>
          <td>{o.name}<br /><a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Dropfolio order ${o.id}`)}`}>{o.email}</a></td>
          <td>{o.dropId ? <a href={`/admin/drops/${o.dropId}`}>{o.title}</a> : o.listingId ? <a href={`/admin/listings/${o.listingId}`}>{o.title}</a> : o.title}</td>
          <td>{o.cards.map((c, i) => <div key={i}>{c.title} <span className="muted">· {c.grade}</span></div>)}</td>
          <td>{money$(o.amount)}</td>
          <td><OrderStatusSelect id={o.id} status={o.status} /></td>
        </tr>)}</tbody>
      </table> : <p className="muted">No orders yet. They appear when a set or single is bought, or a mystery card is pulled.</p>}
    </main>
  </>;
}
