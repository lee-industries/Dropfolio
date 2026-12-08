import { redirect } from 'next/navigation';
import { AdminHeader } from '@/components/admin/admin-chrome';
import { CardArt } from '@/components/card-grid';
import { LISTING_STATUS_LABEL, money$, type Listing } from '@/lib/drops';
import { isAdmin, usingDefaultLogin } from '@/lib/server/auth';
import { listListings } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop listings' };

export default async function ListingsPage() {
  if (!(await isAdmin())) redirect('/admin/login');
  let listings: Listing[] = [];
  let error = '';
  try { listings = await listListings('all'); } catch (e) { error = e instanceof Error ? e.message : 'Could not load the listings.'; }
  const groups: [string, Listing[]][] = [
    ['In the shop', listings.filter(l => l.status === 'active')],
    ['Hidden', listings.filter(l => l.status === 'hidden')],
    ['Sold', listings.filter(l => l.status === 'sold')],
  ];

  return <>
    <AdminHeader current="listings" defaultLogin={usingDefaultLogin()} />
    <main className="admin">
      <div className="admin-title"><h1>Shop listings</h1><a className="button" href="/admin/inventory">+ List a card from inventory</a></div>
      {error && <p className="notice error">{error}</p>}
      <p className="fine">Single cards for sale in the shop, each with its own title, description and price. List a card from the Inventory page; it starts hidden so you can write it up first.</p>
      {groups.map(([title, list]) => <section key={title}>
        <h2>{title} <span className="muted">({list.length})</span></h2>
        {list.length ? <table className="table">
          <thead><tr><th></th><th>Listing</th><th>Status</th><th>Price</th><th>Est. value</th><th>Updated</th></tr></thead>
          <tbody>{list.map(l => <tr key={l.id}>
            <td className="thumb"><CardArt card={l.card} /></td>
            <td><a href={`/admin/listings/${l.id}`}><strong>{l.title}</strong></a>{l.featured && <span className="featured-tag inline">Featured</span>}<br /><span className="muted">{l.subtitle}</span></td>
            <td><span className={`listing-status ${l.status}`}>{LISTING_STATUS_LABEL[l.status]}</span></td>
            <td>{money$(l.price)}{l.compareAtPrice !== null && <><br /><s className="muted">{money$(l.compareAtPrice)}</s></>}</td>
            <td>{l.card.value !== null ? money$(l.card.value) : '—'}</td>
            <td>{new Date(l.soldAt ?? l.updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
          </tr>)}</tbody>
        </table> : <p className="muted">None.</p>}
      </section>)}
    </main>
  </>;
}
