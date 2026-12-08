import { discountPercent, money$, phaseOf, type Listing } from '@/lib/drops';
import type { DropSummary } from '@/lib/server/db';
import { CardArt } from './card-grid';
import { Countdown } from './countdown';

/** A set in the storefront's lists: its cover cards, phase, price and time left. */
export function DropTile({ drop }: { drop: DropSummary }) {
  const phase = phaseOf(drop);
  return <a className={`drop-tile phase-${phase}`} href={`/drops/${drop.id}`}>
    <div className="drop-cover">{drop.cover.map((c, i) => <CardArt key={i} card={c} sealed={phase === 'mystery'} />)}</div>
    <div className="drop-tile-body">
      <span className={`phase-pill ${phase}`}>{PHASE_LABEL[phase]}</span>
      <h3>{drop.title}</h3>
      <p className="muted">{drop.cardCount} {drop.cardCount === 1 ? 'card' : 'cards'}{drop.value > 0 && ` · est. value ${money$(drop.value)}`}</p>
      {phase === 'onsale' && <p className="price-line"><strong>{money$(drop.price)}</strong> for the set · ends in <Countdown until={drop.saleEndsAt} reloadAtZero={false} /></p>}
      {phase === 'upcoming' && <p className="price-line"><strong>{money$(drop.price)}</strong> for the set · on sale in <Countdown until={drop.saleStartsAt} reloadAtZero={false} /></p>}
      {phase === 'mystery' && drop.mysteryEndsAt && <p className="price-line"><strong>{money$(drop.mysteryPrice)}</strong> per pull · {drop.sealedCount} left · ends in <Countdown until={drop.mysteryEndsAt} reloadAtZero={false} /></p>}
      {phase === 'sold' && <p className="price-line">Sold for <strong>{money$(drop.price)}</strong></p>}
      {phase === 'closed' && <p className="price-line muted">Mystery pulls closed</p>}
    </div>
  </a>;
}

/** A single card in the shop. */
export function ListingTile({ listing }: { listing: Listing }) {
  const off = discountPercent(listing.price, listing.compareAtPrice);
  return <a className="listing-tile" href={`/shop/${listing.id}`}>
    <CardArt card={listing.card} />
    {listing.featured && <span className="featured-tag">Featured</span>}
    <div className="listing-tile-body">
      <strong>{listing.title}</strong>
      {listing.subtitle && <span className="muted">{listing.subtitle}</span>}
      <span className="price-line">
        <strong>{money$(listing.price)}</strong>
        {off && <><s className="was">{money$(listing.compareAtPrice!)}</s> <em className="off">{off}% off</em></>}
        {listing.status === 'sold' && <em className="off">Sold</em>}
      </span>
    </div>
  </a>;
}

export const PHASE_LABEL: Record<string, string> = {
  draft: 'Draft', upcoming: 'Coming soon', onsale: 'On sale', settling: 'Closing…', sold: 'Sold', mystery: 'Mystery pulls', closed: 'Closed', cancelled: 'Cancelled',
};
