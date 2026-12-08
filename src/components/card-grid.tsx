import type { CardSnapshot } from '@/lib/drops';
import { money$ } from '@/lib/drops';

export const photoUrl = (photo: string | null) => (photo ? `/api/photos/${photo}` : '');

export function CardArt({ card, sealed = false }: { card: CardSnapshot; sealed?: boolean }) {
  if (sealed) return <div className="card-art sealed" aria-label="Sealed mystery card"><span>?</span></div>;
  return <div className="card-art">
    {card.photo ? <img src={photoUrl(card.photo)} alt={card.title} loading="lazy" /> : <div className="card-art-empty">{card.title}</div>}
    {card.grade !== 'Raw' && <span className="grade-tag">{card.grade}</span>}
  </div>;
}

/** The cards in a set. Sealed (mystery) cards still show what's in the set, just not which pull is which. */
export function CardGrid({ cards, showValue = true }: { cards: (CardSnapshot & { key: string; pulled?: boolean })[]; showValue?: boolean }) {
  return <ul className="card-grid">
    {cards.map(c => <li key={c.key} className={c.pulled ? 'pulled' : ''}>
      <CardArt card={c} />
      <div className="card-meta">
        <strong>{c.title}</strong>
        <span>{c.subtitle}</span>
        <span className="card-tags"><em>{c.tag}</em><em>{c.grade}</em>{showValue && c.value !== null && <em>est. {money$(c.value)}</em>}</span>
      </div>
      {c.pulled && <span className="pulled-tag">Pulled</span>}
    </li>)}
  </ul>;
}
