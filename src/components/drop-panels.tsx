'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { money$, type CardSnapshot } from '@/lib/drops';
import { CardArt } from './card-grid';
import { Countdown } from './countdown';
import { post, useCustomer } from './customer';

/** Keeps a page fresh: other people's purchases and pulls show up without a manual reload. */
function useLiveRefresh(seconds = 15) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === 'visible') router.refresh(); }, seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);
  return router;
}

function CustomerFields({ value, onChange }: { value: { name: string; email: string }; onChange: (patch: Partial<{ name: string; email: string }>) => void }) {
  return <div className="field-row">
    <label>Your name<input required maxLength={80} autoComplete="name" value={value.name} onChange={e => onChange({ name: e.target.value })} /></label>
    <label>Email<input required type="email" maxLength={160} autoComplete="email" value={value.email} onChange={e => onChange({ email: e.target.value })} /></label>
  </div>;
}

/**
 * Buying at a flat price: a whole set, or a single card from the shop. The price the customer saw is sent with the
 * order, so if it changed in the meantime they're told instead of charged a different amount.
 */
export function BuyPanel({ url, price, compareAtPrice = null, endsAt, what, note }: {
  url: string; price: number; compareAtPrice?: number | null; endsAt?: string; what: 'set' | 'card'; note?: string;
}) {
  const router = useLiveRefresh();
  const [customer, setCustomer] = useCustomer();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage(null);
    try {
      const { orderId } = await post<{ orderId: string }>(url, { ...customer, price });
      setMessage({ ok: true, text: `It's yours! Order ${orderId}. We'll email you to collect payment and ship it.` });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'That purchase could not be completed.' });
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  return <section className="panel">
    <div className="panel-stats">
      <div><span>{what === 'set' ? 'Whole set' : 'Price'}</span><strong>{money$(price)}{compareAtPrice && compareAtPrice > price ? <s className="was">{money$(compareAtPrice)}</s> : null}</strong></div>
      {endsAt && <div><span>Sale ends in</span><strong><Countdown until={endsAt} /></strong></div>}
    </div>
    {message?.ok ? <p className="notice ok">{message.text}</p> : <form onSubmit={e => void submit(e)} className="panel-form">
      <CustomerFields value={customer} onChange={setCustomer} />
      <button className="button wide" disabled={busy}>{busy ? 'Buying…' : `Buy ${what === 'set' ? 'the whole set' : 'now'} · ${money$(price)}`}</button>
      {message && <p className="notice error">{message.text}</p>}
      {note && <p className="fine">{note}</p>}
    </form>}
  </section>;
}

export function MysteryPanel({ dropId, price, left, total, endsAt }: { dropId: string; price: number; left: number; total: number; endsAt: string }) {
  const router = useLiveRefresh();
  const [customer, setCustomer] = useCustomer();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reveal, setReveal] = useState<{ card: CardSnapshot; orderId: string; flipped: boolean } | null>(null);

  async function pull(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setReveal(null);
    try {
      const result = await post<{ card: CardSnapshot; orderId: string }>(`/api/drops/${dropId}/pull`, customer);
      setReveal({ ...result, flipped: false });
      setTimeout(() => setReveal(r => (r ? { ...r, flipped: true } : r)), 700);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That pull could not be completed.');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel mystery">
    <div className="panel-stats">
      <div><span>Per pull</span><strong>{money$(price)}</strong></div>
      <div><span>Left</span><strong>{left} of {total}</strong></div>
      <div><span>Ends in</span><strong><Countdown until={endsAt} /></strong></div>
    </div>
    {reveal && <div className={`reveal ${reveal.flipped ? 'flipped' : ''}`} role="status">
      <div className="reveal-card">
        <div className="reveal-back"><CardArt card={reveal.card} sealed /></div>
        <div className="reveal-front"><CardArt card={reveal.card} /></div>
      </div>
      {reveal.flipped && <p><strong>You pulled {reveal.card.title}</strong><br />{reveal.card.subtitle} · {reveal.card.grade}<br /><span className="muted">Order {reveal.orderId}. We&apos;ll email you to collect payment and ship it.</span></p>}
    </div>}
    {left > 0 ? <form onSubmit={e => void pull(e)} className="panel-form">
      <CustomerFields value={customer} onChange={setCustomer} />
      <button className="button wide" disabled={busy}>{busy ? 'Pulling…' : `Pull a mystery card · ${money$(price)}`}</button>
      {error && <p className="notice error">{error}</p>}
      <p className="fine">Every pull is one random card from this set. The cards still sealed are shown below; you won&apos;t know which one you get until you pull.</p>
    </form> : <p className="notice">Every pull in this set is gone.</p>}
  </section>;
}
