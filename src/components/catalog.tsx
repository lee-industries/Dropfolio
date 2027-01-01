import Link from 'next/link';
import { formatPrice, type CatalogCard } from '@/lib/catalog';
export function SingleTile({ card }: { card: CatalogCard }) {
  return <Link className="single-inventory-item" href={`/drops/${card.id}`}>
    <div className="single-inventory-photo">
      {card.images[0] ? <img src={card.images[0]} alt={`${card.title} — front photo`} loading="lazy" /> : <div className="single-inventory-empty"><svg viewBox="0 0 64 80" fill="none" aria-hidden="true"><rect x="10" y="5" width="44" height="66" rx="5" /><path d="M20 20h24M20 56h24M20 62h15" /></svg><span>Photo coming soon</span></div>}
      <span className="single-inventory-category">Single</span>
    </div>
    <div className="single-inventory-info"><h3>{card.title}</h3><div className="single-inventory-footer"><strong>{formatPrice(card)}</strong><span className="single-inventory-open"><span className="sr-only">View card details</span><span aria-hidden="true">↗</span></span></div></div>
  </Link>;
}
export function CardTile({ card }: { card: CatalogCard }) {
  if (card.kind === 'single') return <SingleTile card={card} />;
  return <article className="drop-product-row"><a data-photo-count={Math.min(card.images.length, 3)} className={`drop-product-photo ${card.kind === 'collection' ? 'collection-photos' : ''}`} href={`/drops/${card.id}`} aria-label={`View ${card.title}`}>
    {card.images.length ? (card.kind === 'collection' ? card.images.slice(0, 3) : card.images.slice(0, 1)).map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${card.title} — photo ${index + 1}`} loading="lazy" />) : <div className="drop-photo-empty">Photo coming soon</div>}
  </a><div className="drop-product-info"><span className="drop-product-label">{card.kind === 'collection' ? (card.cardCount ? `${card.cardCount}-CARD COLLECTION` : 'COLLECTION') : 'SINGLE CARD'}</span><h3><a href={`/drops/${card.id}`}>{card.title}</a></h3><p>{card.description || 'Take a closer look at this card and its details.'}</p><div className="drop-product-purchase"><strong>{formatPrice(card)}</strong><a className="button ghost" href={`/drops/${card.id}`}>{card.kind === 'collection' ? 'View collection' : 'View card'} <span aria-hidden="true">↗</span></a></div></div></article>;
}
