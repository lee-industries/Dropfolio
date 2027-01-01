import type { Highlight } from '@/content/highlights';
import type { MonthlyOffer } from '@/lib/monthly-offer';
import { formatPrice } from '@/lib/catalog';
import settings from '@/content/promotion-settings.json';

function Art({ item, sold = false }: { item: Highlight; sold?: boolean }) {
  return <div className={`promotion-art ${sold ? 'promotion-art-sold' : ''}`}>
    {item.image ? <img src={item.image.src} alt={item.image.alt} /> : <div className="promotion-placeholder" aria-hidden="true"><span>◆</span><small>{item.id === 'monthly' ? 'THE MONTHLY DROP' : 'THE LIVE TABLE'}</small></div>}
    {sold && <span className="sold-out-stamp">Out of stock</span>}
  </div>;
}

export function HighlightsView({ monthly, weekly, offer }: { monthly: Highlight; weekly: Highlight; offer: MonthlyOffer }) {
  const sold = offer.state === 'out_of_stock';
  return <section className="promotions-section" aria-label="Monthly drop and Tuesday live auction">
    <article id="highlight-monthly" className={`promotion-card monthly-promotion ${sold ? 'is-sold-out' : ''}`} aria-labelledby="monthly-promotion-title">
      <div className="promotion-top"><span>THE MONTHLY DROP</span><span className="promotion-status">{sold ? 'OUT OF STOCK' : offer.state === 'available' ? 'ONE PURCHASE ONLY' : offer.state === 'coming_soon' ? 'COMING SOON' : 'CHECK BACK SOON'}</span></div>
      <div className="promotion-body">
        <Art item={monthly} sold={sold} />
        <div className="promotion-copy">
          <h2 id="monthly-promotion-title">{monthly.featured ? monthly.title : 'Your next monthly drop.'}</h2>
          <p className="promotion-description">{sold ? 'This drop has been claimed. Catch the next release.' : monthly.featured ? monthly.description : 'One featured offer, available until claimed.'}</p>
          {monthly.game && <a className="promotion-game-brief" href={monthly.game.source.href} target="_blank" rel="noopener noreferrer">View game details <span aria-hidden="true">↗</span></a>}
          <div className="promotion-purchase">
            {offer.amount != null && offer.currency && <strong>{formatPrice({ amount: offer.amount, currency: offer.currency })}</strong>}
            {offer.state === 'available' ? <a className="button" href="/monthly/buy">Buy this drop <span aria-hidden="true">↗</span></a> : <span className="promotion-disabled" role="status">{sold ? 'Out of stock' : offer.state === 'coming_soon' ? 'Coming soon' : 'Temporarily unavailable'}</span>}
          </div>
          {offer.state === 'available' && <p className="promotion-fine">Flat-rate shipping added at checkout.</p>}
        </div>
      </div>
    </article>
    <article id="highlight-whatnot" className="promotion-card whatnot-promotion" aria-labelledby="whatnot-promotion-title">
      <div className="promotion-top"><span>DROP FOLIO / WHATNOT</span><span className="promotion-status">EVERY TUESDAY</span></div>
      <div className="promotion-body">
        <a className="promotion-art-link" href={settings.whatnotUrl} target="_blank" rel="noopener noreferrer" aria-label="Watch Dropfolio on Whatnot"><Art item={weekly} /></a>
        <div className="promotion-copy">
          <p className="promotion-eyebrow">{settings.streamSchedule}</p>
          <h2 id="whatnot-promotion-title">Live cards. ${settings.startingBid} starts.</h2>
          <p className="promotion-description">Sports cards for your collection, live on Whatnot.</p>
          <a className="button whatnot-button" href={settings.whatnotUrl} target="_blank" rel="noopener noreferrer">Watch on Whatnot <span aria-hidden="true">↗</span></a>
          <p className="promotion-fine">Starting bids · final prices vary.</p>
        </div>
      </div>
    </article>
  </section>;
}
