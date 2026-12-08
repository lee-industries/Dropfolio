import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CardGrid } from '@/components/card-grid';
import { Countdown } from '@/components/countdown';
import { BuyPanel, MysteryPanel } from '@/components/drop-panels';
import { PHASE_LABEL } from '@/components/drop-tile';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { money$, phaseOf, publicName, setValue } from '@/lib/drops';
import { getDrop } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const detail = await getDrop((await params).id).catch(() => null);
  return { title: detail?.drop.title ?? 'Drop', description: detail?.drop.description || undefined };
}

export default async function DropPage({ params }: Props) {
  const detail = await getDrop((await params).id);
  if (!detail) notFound();
  const { drop, items, buyer } = detail;
  const phase = phaseOf(drop);
  const cards = items.map(i => i.card);
  const value = setValue(cards);
  const sealed = items.filter(i => i.status === 'sealed').length;
  const pulled = items.filter(i => i.status === 'pulled').length;

  return <>
    <SiteHeader />
    <main className="drop-page">
      <a className="back" href="/">← All drops</a>
      <div className="drop-layout">
        <div>
          <span className={`phase-pill ${phase}`}>{PHASE_LABEL[phase]}</span>
          <h1>{drop.title}</h1>
          <p className="muted">{items.length} {items.length === 1 ? 'card' : 'cards'}{value > 0 && ` · est. market value ${money$(value)}`}</p>
          {drop.description && <p className="description">{drop.description}</p>}
        </div>

        <aside>
          {phase === 'onsale' && <BuyPanel url={`/api/drops/${drop.id}/buy`} what="set" price={drop.price} endsAt={drop.saleEndsAt}
            note={`One buyer takes every card in the set. If nobody buys it by the deadline, it opens as mystery pulls at ${money$(drop.mysteryPrice)} each.`} />}
          {phase === 'upcoming' && <section className="panel">
            <div className="panel-stats">
              <div><span>Whole set</span><strong>{money$(drop.price)}</strong></div>
              <div><span>On sale in</span><strong><Countdown until={drop.saleStartsAt} /></strong></div>
            </div>
            <p className="fine">The whole set goes on sale soon at one flat price. If nobody buys it, it becomes mystery pulls at {money$(drop.mysteryPrice)} each.</p>
          </section>}
          {phase === 'mystery' && drop.mysteryEndsAt && <MysteryPanel dropId={drop.id} price={drop.mysteryPrice} left={sealed} total={items.length} endsAt={drop.mysteryEndsAt} />}
          {phase === 'sold' && <section className="panel"><p className="result">Sold{buyer ? <> to <strong>{publicName(buyer)}</strong></> : ''} for <strong>{money$(drop.price)}</strong>.</p></section>}
          {phase === 'closed' && <section className="panel"><p className="result">This drop has closed. {pulled} {pulled === 1 ? 'card was' : 'cards were'} pulled; the rest went back into the collection.</p></section>}
          {phase === 'settling' && <section className="panel"><p className="result">This drop just ended. Refresh in a moment for the result.</p></section>}
        </aside>
      </div>

      <h2>{phase === 'mystery' ? 'What’s in the set' : 'The set'}</h2>
      <CardGrid cards={items.map(i => ({ ...i.card, key: i.id, pulled: i.status === 'pulled' }))} />
    </main>
    <SiteFooter />
  </>;
}
