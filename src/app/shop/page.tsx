import { ListingTile } from '@/components/drop-tile';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import type { Listing } from '@/lib/drops';
import { listListings } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop singles' };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  let listings: Listing[] = [];
  let unavailable = '';
  try { listings = await listListings('shop'); }
  catch (error) { unavailable = error instanceof Error ? error.message : 'The shop is unavailable right now.'; console.error('Shop failed', error); }
  const shown = kind === 'pokemon' || kind === 'sports' ? listings.filter(l => l.card.kind === kind) : listings;

  return <>
    <SiteHeader />
    <main className="shop">
      <div className="section-head">
        <h1>Singles</h1>
        <nav className="chips">
          <a href="/shop" aria-current={!kind ? 'page' : undefined}>All</a>
          <a href="/shop?kind=pokemon" aria-current={kind === 'pokemon' ? 'page' : undefined}>Pokémon</a>
          <a href="/shop?kind=sports" aria-current={kind === 'sports' ? 'page' : undefined}>Sports</a>
        </nav>
      </div>
      {unavailable && <p className="notice error">{unavailable}</p>}
      {shown.length ? <div className="listing-grid">{shown.map(l => <ListingTile key={l.id} listing={l} />)}</div>
        : <p className="muted empty">No singles for sale right now. Check back soon.</p>}
    </main>
    <SiteFooter />
  </>;
}
