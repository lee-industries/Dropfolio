import { Highlights } from '@/components/highlights';
import { groupDrops } from '@/lib/catalog';
import { requireOnboardedUser } from '@/lib/server/access';
import { CardTile } from '@/components/catalog';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { listCards } from '@/lib/server/stripe';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'View drops' };
export default async function DropsPage() {
  await requireOnboardedUser();
  let cards: Awaited<ReturnType<typeof listCards>> = [];
  let failed = false;
  try { cards = await listCards(); } catch (error) { console.error('Stripe catalog unavailable', error); failed = true; }
  const { collections, singles } = groupDrops(cards);
  return <><SiteHeader /><main className="drops-page"><h1 className="sr-only">View drops</h1><Highlights />
    {failed ? <p className="notice error">Drops are temporarily unavailable. Please try again shortly.</p> : <>
      <section className="drop-products" aria-labelledby="collection-drops"><div className="drop-products-heading"><div><p className="eyebrow">Curated for your collection</p><h2 id="collection-drops">Collections</h2></div><span className="muted">{collections.length} active {collections.length === 1 ? 'collection' : 'collections'}</span></div>
        {collections.length ? <div className="drop-product-list">{collections.map(card => <CardTile key={card.id} card={card} />)}</div> : <p className="empty muted">No collections are available right now.</p>}
      </section>
      <section className="drop-products" aria-labelledby="single-drops"><div className="drop-products-heading"><div><p className="eyebrow">Find your next favorite</p><h2 id="single-drops">Singles</h2></div><span className="muted">{singles.length} individual {singles.length === 1 ? 'card' : 'cards'}</span></div>
        {singles.length ? <div className="single-inventory-grid">{singles.map(card => <CardTile key={card.id} card={card} />)}</div> : <p className="empty muted">No singles are available right now.</p>}
      </section>
    </>}</main><SiteFooter /></>;
}
