import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { photoUrl } from '@/components/card-grid';
import { BuyPanel } from '@/components/drop-panels';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { discountPercent, money$ } from '@/lib/drops';
import { getListing } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await getListing((await params).id).catch(() => null);
  return { title: listing?.title ?? 'Card', description: listing?.description || listing?.subtitle || undefined };
}

export default async function ListingPage({ params }: Props) {
  const listing = await getListing((await params).id);
  if (!listing) notFound();
  const { card } = listing;
  const photos = card.photos?.length ? card.photos : card.photo ? [card.photo] : [];
  const off = discountPercent(listing.price, listing.compareAtPrice);

  return <>
    <SiteHeader />
    <main className="drop-page">
      <a className="back" href="/shop">← All singles</a>
      <div className="drop-layout">
        <div>
          <div className="gallery">
            {photos.length ? photos.map((p, i) => <img key={p} src={photoUrl(p)} alt={`${listing.title}${i ? ` (photo ${i + 1})` : ''}`} />)
              : <div className="card-art"><div className="card-art-empty">{listing.title}</div></div>}
          </div>
        </div>
        <aside>
          <span className="phase-pill onsale">{card.kind === 'pokemon' ? 'Pokémon' : card.tag}</span>
          <h1>{listing.title}</h1>
          {listing.subtitle && <p className="muted">{listing.subtitle}</p>}
          <dl className="terms">
            <dt>Grade</dt><dd>{card.grade}</dd>
            {card.tag && card.tag !== 'Pokémon' && <><dt>{card.kind === 'pokemon' ? 'Language' : 'Sport'}</dt><dd>{card.tag}</dd></>}
            {off && <><dt>You save</dt><dd>{off}% off {money$(listing.compareAtPrice!)}</dd></>}
          </dl>
          {listing.status === 'sold'
            ? <section className="panel"><p className="result">This card has sold.</p></section>
            : <BuyPanel url={`/api/shop/${listing.id}/buy`} what="card" price={listing.price} compareAtPrice={listing.compareAtPrice} />}
          {listing.description && <p className="description">{listing.description}</p>}
        </aside>
      </div>
    </main>
    <SiteFooter />
  </>;
}
