'use client';
import { useMemo, useState } from 'react';
import { money$, LISTING_STATUS_LABEL, type Listing, type ListingStatus } from '@/lib/drops';
import type { VaultCard } from '@/lib/vault';
import { CardArt } from '../card-grid';
import { adminFetch } from './admin-chrome';

const STATUSES = ['Available', 'Reserved', 'Listed', 'Personal', 'Sold'];
const SET_LABEL: Record<string, string> = { draft: 'draft', live: 'on sale', mystery: 'mystery pulls', sold: 'sold', closed: 'closed' };

/** The raw vault: every card and status, what it cost, what it's worth, and where it is in Dropfolio. */
export function InventoryTable({ cards }: { cards: VaultCard[] }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'pokemon' | 'sports'>('all');
  const [status, setStatus] = useState('all');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const shown = useMemo(() => cards.filter(c => (kind === 'all' || c.kind === kind) && (status === 'all' || c.status === status)
    && (!query.trim() || `${c.title} ${c.subtitle} ${c.tag} ${c.grade} ${c.cert} ${c.id}`.toLowerCase().includes(query.trim().toLowerCase()))), [cards, kind, status, query]);
  const count = (s: string) => cards.filter(c => c.status === s).length;
  const sum = (list: VaultCard[], pick: (c: VaultCard) => number | null) => list.reduce((n, c) => n + (pick(c) ?? 0), 0);
  const inStock = cards.filter(c => c.status !== 'Sold');

  async function list(card: VaultCard) {
    setBusy(card.id); setError('');
    try {
      const { listing } = await adminFetch<{ listing: Listing }>('/api/admin/listings', { method: 'POST', body: JSON.stringify({ cardId: card.id }) });
      window.location.assign(`/admin/listings/${listing.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not list the card.');
      setBusy('');
    }
  }

  return <>
    <div className="stat-row">
      <div><span>Cards in stock</span><strong>{inStock.length}</strong></div>
      <div><span>Cost in stock</span><strong>{money$(sum(inStock, c => c.cost))}</strong></div>
      <div><span>Est. value in stock</span><strong>{money$(sum(inStock, c => c.value))}</strong></div>
      <div><span>Sold</span><strong>{count('Sold')} · {money$(sum(cards, c => c.soldPrice))}</strong></div>
    </div>
    <div className="picker-tools">
      <input type="search" placeholder="Search name, set, player, grade, cert…" value={query} onChange={e => setQuery(e.target.value)} />
      <select value={kind} onChange={e => setKind(e.target.value as typeof kind)}><option value="all">Pokémon & sports</option><option value="pokemon">Pokémon</option><option value="sports">Sports</option></select>
      <select value={status} onChange={e => setStatus(e.target.value)}>
        <option value="all">Every status ({cards.length})</option>
        {STATUSES.map(s => <option key={s} value={s}>{s} ({count(s)})</option>)}
      </select>
    </div>
    {error && <p className="notice error">{error}</p>}
    {!shown.length ? <p className="muted">{cards.length ? 'No cards match.' : 'The vault is empty. Add cards in Cardfolio.'}</p> : <table className="table inventory">
      <thead><tr><th></th><th>Card</th><th>Grade</th><th>Vault status</th><th>Cost</th><th>Est. value</th><th>In Dropfolio</th><th></th></tr></thead>
      <tbody>{shown.map(c => <tr key={c.id}>
        <td className="thumb"><CardArt card={c} /></td>
        <td><strong>{c.title}</strong><br /><span className="muted">{c.subtitle}</span><br /><span className="muted">{c.tag}{c.cert && ` · cert ${c.cert}`}</span></td>
        <td>{c.grade}</td>
        <td><span className={`vault-status ${c.status.toLowerCase()}`}>{c.status}</span>{c.status === 'Sold' && c.soldPrice !== null && <><br /><span className="muted">{money$(c.soldPrice)}{c.soldAt && ` · ${c.soldAt}`}</span></>}</td>
        <td>{c.cost !== null ? money$(c.cost) : '—'}</td>
        <td>{c.value !== null ? money$(c.value) : '—'}</td>
        <td>
          {c.set && <div>Set: <a href={`/admin/drops/${c.set.id}`}>{c.set.title}</a> <span className="muted">({SET_LABEL[c.set.status] ?? c.set.status})</span></div>}
          {c.listing && <div>Shop: <a href={`/admin/listings/${c.listing.id}`}>{money$(c.listing.price)}</a> <span className="muted">({LISTING_STATUS_LABEL[c.listing.status as ListingStatus] ?? c.listing.status})</span></div>}
          {!c.set && !c.listing && <span className="muted">—</span>}
        </td>
        <td>{c.status === 'Available' && <button className="button small" disabled={Boolean(busy)} onClick={() => void list(c)}>{busy === c.id ? 'Listing…' : 'List in shop'}</button>}</td>
      </tr>)}</tbody>
    </table>}
    <p className="fine">Cards are added and edited in Cardfolio. Only Available cards can be listed in the shop or added to a set. To put a card in a set, open the set and add it from the vault.</p>
  </>;
}
