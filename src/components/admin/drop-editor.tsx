'use client';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { money$, phaseOf, publishProblem, setValue, type Drop, type DropItem } from '@/lib/drops';
import type { VaultCard } from '@/lib/vault';
import { CardArt } from '../card-grid';
import { PHASE_LABEL } from '../drop-tile';
import { adminFetch } from './admin-chrome';

type Detail = { drop: Drop; items: DropItem[]; buyer: string | null };

/** datetime-local works in local time without a zone; the server stores UTC. */
const toLocalInput = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const fromLocalInput = (value: string) => new Date(value).toISOString();
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

export function DropEditor({ initial }: { initial: Detail }) {
  const [detail, setDetail] = useState(initial);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const { drop, items } = detail;
  const phase = phaseOf(drop);
  const draft = drop.status === 'draft';
  const value = setValue(items.map(i => i.card));

  async function act(action: string, body: object = {}, success = 'Saved') {
    setBusy(action); setMessage(null);
    try {
      const next = await adminFetch<Detail & { skipped?: number }>(`/api/admin/drops/${drop.id}`, { method: 'PATCH', body: JSON.stringify({ action, ...body }) });
      setDetail(next);
      setMessage({ ok: true, text: next.skipped ? `${success}. ${next.skipped} ${next.skipped === 1 ? 'card was' : 'cards were'} no longer available and skipped.` : success });
      return true;
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'That did not work.' });
      return false;
    } finally {
      setBusy('');
    }
  }

  const problem = draft ? publishProblem(drop, items.length) : null;

  return <div className="editor">
    <div className="admin-title">
      <div>
        <a className="back" href="/admin">← Sets</a>
        <h1>{drop.title} <span className={`phase-pill ${phase}`}>{PHASE_LABEL[phase]}</span></h1>
        <p className="muted">{items.length} {items.length === 1 ? 'card' : 'cards'} · est. value {money$(value)}{drop.status !== 'draft' && drop.status !== 'cancelled' && <> · <a href={`/drops/${drop.id}`} target="_blank" rel="noreferrer">View in store ↗</a></>}</p>
      </div>
      <div className="actions">
        {draft && <button className="button" disabled={Boolean(busy) || Boolean(problem)} title={problem ?? ''} onClick={() => {
          if (confirm(`Publish "${drop.title}"? Its price and dates lock, and it goes on sale ${when(drop.saleStartsAt)}.`)) void act('publish', {}, 'Published. The set is in the store.');
        }}>{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>}
        {(draft || drop.status === 'live') && <button className="button ghost danger" disabled={Boolean(busy)} onClick={() => {
          if (confirm('Cancel this set? Its cards go back to Available in the vault.')) void act('cancel', {}, 'Cancelled. Cards are back in stock.');
        }}>Cancel set</button>}
        {phase === 'mystery' && <button className="button ghost" disabled={Boolean(busy)} onClick={() => {
          if (confirm('End mystery pulls now? Unpulled cards go back to Available in the vault.')) void act('end-mystery', {}, 'Mystery pulls ended. Leftovers are back in stock.');
        }}>End mystery now</button>}
      </div>
    </div>
    {message && <p className={`notice ${message.ok ? 'ok' : 'error'}`}>{message.text}</p>}
    {draft && problem && <p className="notice">Before publishing: {problem}</p>}
    {drop.status === 'sold' && detail.buyer && <p className="notice ok">Bought by {detail.buyer} for {money$(drop.price)}. See <a href="/admin/orders">Orders</a>.</p>}

    <div className="editor-grid">
      <Terms key={drop.status} drop={drop} busy={busy === 'update'} cardCount={items.length} value={value} onSave={d => act('update', { drop: d }, draft ? 'Terms saved' : 'Copy saved')} />

      <section className="panel">
        <h2>Cards in this set</h2>
        {items.length ? <ul className="item-list">{items.map(i => <li key={i.id}>
          <CardArt card={i.card} />
          <div><strong>{i.card.title}</strong><span className="muted">{i.card.subtitle}</span><span className="muted">{i.card.tag} · {i.card.grade}{i.card.value !== null && ` · est. ${money$(i.card.value)}`}</span></div>
          <span className={`item-status ${i.status}`}>{ITEM_LABEL[i.status]}</span>
          {draft && <button className="link danger" disabled={Boolean(busy)} onClick={() => void act('remove', { itemId: i.id }, 'Card removed and back in stock')}>Remove</button>}
        </li>)}</ul> : <p className="muted">No cards yet. Add some from the vault below.</p>}
      </section>
    </div>

    {draft && <CardPicker key={items.length} busy={busy === 'add'} onAdd={ids => act('add', { cardIds: ids }, `Added and reserved in the vault`)} />}
  </div>;
}

const ITEM_LABEL: Record<DropItem['status'], string> = { held: 'In set', sealed: 'Sealed', pulled: 'Pulled', sold: 'Sold', returned: 'Back in stock' };

/** A draft's full terms, or a published set's copy (its price and dates are locked) with the terms shown read-only. */
function Terms({ drop, busy, cardCount, value, onSave }: { drop: Drop; busy: boolean; cardCount: number; value: number; onSave: (d: object) => Promise<boolean> }) {
  const draft = drop.status === 'draft';
  const [form, setForm] = useState(() => ({
    title: drop.title, description: drop.description, price: String(drop.price), mysteryPrice: String(drop.mysteryPrice), mysteryHours: String(drop.mysteryHours),
    saleStartsAt: toLocalInput(drop.saleStartsAt), saleEndsAt: toLocalInput(drop.saleEndsAt),
  }));
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));
  const mysteryTotal = Number(form.mysteryPrice) * cardCount;

  function submit(event: FormEvent) {
    event.preventDefault();
    void onSave(draft ? {
      title: form.title, description: form.description, price: Number(form.price), mysteryPrice: Number(form.mysteryPrice), mysteryHours: Number(form.mysteryHours),
      saleStartsAt: fromLocalInput(form.saleStartsAt), saleEndsAt: fromLocalInput(form.saleEndsAt),
    } : { title: form.title, description: form.description });
  }

  const copy = <>
    <label>Title<input required maxLength={120} value={form.title} onChange={e => set({ title: e.target.value })} /></label>
    <label>Description<textarea rows={4} maxLength={4000} value={form.description} onChange={e => set({ description: e.target.value })} placeholder="What makes this set worth taking. Shown on the set's page." /></label>
  </>;

  if (!draft) {
    return <form className="panel terms-form" onSubmit={submit}>
      <h2>Set details</h2>
      {drop.status !== 'cancelled' && <>{copy}<button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save title & description'}</button></>}
      <dl className="terms">
        <dt>Set price</dt><dd>{money$(drop.price)}{value ? ` (${pct(drop.price, value)} of value)` : ''}</dd>
        <dt>On sale</dt><dd>{when(drop.saleStartsAt)} → {when(drop.saleEndsAt)}</dd>
        <dt>Mystery pulls</dt><dd>{money$(drop.mysteryPrice)} each, for {drop.mysteryHours}h{drop.mysteryEndsAt ? ` (until ${when(drop.mysteryEndsAt)})` : ''}</dd>
      </dl>
      <p className="fine">A published set keeps its price and dates. Cancel it (while unsold) to change them.</p>
    </form>;
  }

  return <form className="panel terms-form" onSubmit={submit}>
    <h2>Terms</h2>
    {copy}
    <div className="field-row">
      <label>Set price ($)<input required type="number" min="0.01" step="0.01" value={form.price} onChange={e => set({ price: e.target.value })} /></label>
    </div>
    <div className="field-row">
      <label>On sale from<input required type="datetime-local" value={form.saleStartsAt} onChange={e => set({ saleStartsAt: e.target.value })} /></label>
      <label>Sale ends<input required type="datetime-local" value={form.saleEndsAt} onChange={e => set({ saleEndsAt: e.target.value })} /></label>
    </div>
    <div className="field-row">
      <label>Mystery pull price ($)<input required type="number" min="0.01" step="0.01" value={form.mysteryPrice} onChange={e => set({ mysteryPrice: e.target.value })} /></label>
      <label>Mystery window (hours)<input required type="number" min="1" max="720" step="1" value={form.mysteryHours} onChange={e => set({ mysteryHours: e.target.value })} /></label>
    </div>
    <p className="fine">
      Set value {money$(value)}. The set price is {value ? `${pct(Number(form.price), value)} of value` : 'not compared (no values yet)'}.
      {cardCount > 0 && ` If every mystery pull sells: ${money$(mysteryTotal)}${value ? ` (${pct(mysteryTotal, value)} of value)` : ''}.`}
    </p>
    <button className="button" disabled={busy}>{busy ? 'Saving…' : 'Save terms'}</button>
  </form>;
}

/** Vault cards that can go into the set: Available, and not in another set or the shop. */
function CardPicker({ busy, onAdd }: { busy: boolean; onAdd: (ids: string[]) => Promise<boolean> }) {
  const [cards, setCards] = useState<VaultCard[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'pokemon' | 'sports'>('all');
  const [picked, setPicked] = useState<Set<string>>(new Set());

  useEffect(() => {
    adminFetch<{ cards: VaultCard[] }>('/api/admin/inventory')
      .then(r => setCards(r.cards.filter(c => c.status === 'Available')))
      .catch(e => setError(e instanceof Error ? e.message : 'Could not load the vault.'));
  }, []);

  const shown = useMemo(() => (cards ?? []).filter(c => (kind === 'all' || c.kind === kind)
    && (!query.trim() || `${c.title} ${c.subtitle} ${c.tag} ${c.grade}`.toLowerCase().includes(query.trim().toLowerCase()))), [cards, kind, query]);
  const toggle = (id: string) => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const pickedValue = setValue((cards ?? []).filter(c => picked.has(c.id)));

  return <section className="panel">
    <div className="picker-head">
      <h2>Add from the vault</h2>
      <span className="muted">Available cards only. Adding one reserves it in Cardfolio.</span>
    </div>
    <div className="picker-tools">
      <input type="search" placeholder="Search name, set, player, grade…" value={query} onChange={e => setQuery(e.target.value)} />
      <select value={kind} onChange={e => setKind(e.target.value as typeof kind)}><option value="all">Pokémon & sports</option><option value="pokemon">Pokémon</option><option value="sports">Sports</option></select>
      <button className="button" disabled={busy || !picked.size} onClick={() => void onAdd([...picked])}>{busy ? 'Adding…' : `Add ${picked.size || ''} ${picked.size === 1 ? 'card' : 'cards'}${picked.size ? ` (est. ${money$(pickedValue)})` : ''}`}</button>
    </div>
    {error && <p className="notice error">{error}</p>}
    {cards === null && !error ? <p className="muted">Loading the vault…</p>
      : !shown.length ? <p className="muted">{cards?.length ? 'No cards match.' : 'No available cards in the vault. Add cards in Cardfolio, or set their status to Available.'}</p>
      : <ul className="picker-grid">{shown.map(c => <li key={c.id}>
        <label className={picked.has(c.id) ? 'on' : ''}>
          <input type="checkbox" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
          <CardArt card={c} />
          <strong>{c.title}</strong>
          <span className="muted">{c.subtitle}</span>
          <span className="muted">{c.tag} · {c.grade}{c.value !== null && ` · ${money$(c.value)}`}</span>
        </label>
      </li>)}</ul>}
  </section>;
}
