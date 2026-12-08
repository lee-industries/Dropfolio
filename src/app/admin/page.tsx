import { redirect } from 'next/navigation';
import { AdminHeader } from '@/components/admin/admin-chrome';
import { NewDropButton } from '@/components/admin/new-drop';
import { PHASE_LABEL } from '@/components/drop-tile';
import { money$, phaseOf } from '@/lib/drops';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';
import { listDrops, listOrders, type DropSummary } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin' };

export default async function AdminHome() {
  if (!(await isAdmin())) redirect('/admin/login');
  let drops: DropSummary[] = [];
  let pending = 0;
  let error = '';
  try {
    [drops, pending] = await Promise.all([listDrops('all'), listOrders().then(o => o.filter(x => x.status === 'pending_payment').length)]);
  } catch (e) { error = e instanceof Error ? e.message : 'Could not load the sets.'; }

  const groups: [string, DropSummary[]][] = [
    ['Drafts', drops.filter(d => d.status === 'draft')],
    ['Live', drops.filter(d => ['upcoming', 'onsale', 'settling'].includes(phaseOf(d)))],
    ['Mystery pulls', drops.filter(d => phaseOf(d) === 'mystery')],
    ['Finished', drops.filter(d => ['sold', 'closed', 'cancelled'].includes(d.status))],
  ];

  return <>
    <AdminHeader current="sets" defaultLogin={usingDefaultLogin()} />
    <main className="admin">
      <div className="admin-title">
        <h1>Sets</h1>
        <NewDropButton />
      </div>
      {error && <p className="notice error">{error}</p>}
      {pending > 0 && <p className="notice"><a href="/admin/orders">{pending} {pending === 1 ? 'order is' : 'orders are'} waiting for payment →</a></p>}
      {groups.map(([title, list]) => <section key={title}>
        <h2>{title} <span className="muted">({list.length})</span></h2>
        {list.length ? <table className="table">
          <thead><tr><th>Set</th><th>Status</th><th>Cards</th><th>Est. value</th><th>Price</th><th>Deadline</th></tr></thead>
          <tbody>{list.map(d => {
            const phase = phaseOf(d);
            const deadline = phase === 'upcoming' ? d.saleStartsAt : phase === 'mystery' ? d.mysteryEndsAt : d.status === 'draft' || phase === 'onsale' ? d.saleEndsAt : d.settledAt;
            return <tr key={d.id}>
              <td><a href={`/admin/drops/${d.id}`}><strong>{d.title}</strong></a></td>
              <td><span className={`phase-pill ${phase}`}>{PHASE_LABEL[phase]}</span></td>
              <td>{d.cardCount}{phase === 'mystery' && ` (${d.sealedCount} sealed)`}</td>
              <td>{d.value ? money$(d.value) : '—'}</td>
              <td>{phase === 'mystery' || d.status === 'closed' ? `${money$(d.mysteryPrice)} / pull` : money$(d.price)}</td>
              <td>{deadline ? new Date(deadline).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</td>
            </tr>;
          })}</tbody>
        </table> : <p className="muted">None.</p>}
      </section>)}
    </main>
  </>;
}
