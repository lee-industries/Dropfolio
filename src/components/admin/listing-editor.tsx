'use client';
import { useState, type FormEvent } from 'react';
import { discountPercent, LISTING_STATUS_LABEL, money$, type Listing } from '@/lib/drops';
import type { VaultCard } from '@/lib/vault';
import { photoUrl } from '../card-grid';
import { adminFetch } from './admin-chrome';

/** One shop listing: its copy and price, whether it's in the shop, and the vault card behind it. */
export function ListingEditor({ initial, vault }: { initial: Listing; vault: VaultCard | null }) {
  const [listing, setListing] = useState(initial);
  const [form, setForm] = useState(() => toForm(initial));
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));
  const editable = listing.status === 'hidden' || listing.status === 'active';
  const price = Number(form.price);
  const cost = vault?.cost ?? null;
  const value = listing.card.value;
  const off = discountPercent(price, form.compareAtPrice ? Number(form.compareAtPrice) : null);
  const photos = listing.card.photos?.length ? listing.card.photos : listing.card.photo ? [listing.card.photo] : [];
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(listing));

  async function send(body: object, action: string, success: string) {
    setBusy(action); setMessage(null);
    try {
      const { listing: next } = await adminFetch<{ listing: Listing }>(`/api/admin/listings/${listing.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setListing(next);
      if (action === 'update') setForm(toForm(next));
      setMessage({ ok: true, text: success });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'That did not work.' });
    } finally {
      setBusy('');
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void send({ action: 'update', listing: {
      title: form.title, subtitle: form.subtitle, description: form.description, price,
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null, featured: form.featured,
    } }, 'update', 'Listing saved');
  }

  const status = (next: 'active' | 'hidden' | 'removed', text: string) => void send({ action: 'status', status: next }, next, text);

  return <div className="editor">
    <div className="admin-title">
      <div>
        <a className="back" href="/admin/listings">← Shop listings</a>
        <h1>{listing.title} <span className={`listing-status ${listing.status}`}>{LISTING_STATUS_LABEL[listing.status]}</span></h1>
        <p className="muted">{listing.status === 'active' || listing.status === 'sold' ? <a href={`/shop/${listing.id}`} target="_blank" rel="noreferrer">View in shop ↗</a> : 'Hidden from the shop. Write it up, then show it.'}</p>
      </div>
      <div className="actions">
        {listing.status === 'hidden' && <button className="button" disabled={Boolean(busy) || dirty} title={dirty ? 'Save your changes first' : ''} onClick={() => status('active', 'In the shop. Customers can buy it now.')}>{busy === 'active' ? 'Showing…' : 'Show in shop'}</button>}
        {listing.status === 'active' && <button className="button ghost" disabled={Boolean(busy)} onClick={() => status('hidden', 'Hidden from the shop. The card stays reserved.')}>Hide</button>}
        {editable && <button className="button ghost danger" disabled={Boolean(busy)} onClick={() => {
          if (confirm('Remove this listing? The card goes back to Available in the vault.')) status('removed', 'Removed. The card is back to Available.');
        }}>Remove listing</button>}
      </div>
    </div>
    {message && <p className={`notice ${message.ok ? 'ok' : 'error'}`}>{message.text}</p>}

    <div className="editor-grid">
      <form className="panel terms-form" onSubmit={save}>
        <h2>Product details</h2>
        <fieldset disabled={!editable} className="plain">
          <label>Title<input required maxLength={140} value={form.title} onChange={e => set({ title: e.target.value })} /></label>
          <label>Subtitle<input maxLength={200} value={form.subtitle} onChange={e => set({ subtitle: e.target.value })} placeholder="Set · number · grade" /></label>
          <label>Description<textarea rows={6} maxLength={6000} value={form.description} onChange={e => set({ description: e.target.value })} placeholder="Condition notes, centering, anything a buyer should know. Shown on the product page." /></label>
          <div className="field-row">
            <label>Price ($)<input required type="number" min="0.01" step="0.01" value={form.price} onChange={e => set({ price: e.target.value })} /></label>
            <label>Was price ($, optional)<input type="number" min="0.01" step="0.01" value={form.compareAtPrice} onChange={e => set({ compareAtPrice: e.target.value })} placeholder="Shown struck through" /></label>
          </div>
          <label className="check"><input type="checkbox" checked={form.featured} onChange={e => set({ featured: e.target.checked })} /> Feature on the home page</label>
        </fieldset>
        <p className="fine">
          {cost !== null && price > 0 && <>Cost {money$(cost)} → margin {money$(price - cost)} ({Math.round(((price - cost) / price) * 100)}%). </>}
          {value !== null && price > 0 && <>Est. value {money$(value)}; price is {Math.round((price / value) * 100)}% of value. </>}
          {off && <>Shown as {off}% off. </>}
          {listing.status === 'active' && 'Price changes apply right away; anyone checking out at the old price is asked to refresh.'}
        </p>
        {editable ? <button className="button" disabled={Boolean(busy) || !dirty}>{busy === 'update' ? 'Saving…' : 'Save listing'}</button>
          : <p className="fine">{listing.status === 'sold' ? `Sold${listing.soldAt ? ` ${new Date(listing.soldAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}` : ''}. See Orders.` : 'This listing was removed. List the card again from Inventory.'}</p>}
      </form>

      <section className="panel">
        <h2>Vault card</h2>
        <div className="gallery small">{photos.map(p => <img key={p} src={photoUrl(p)} alt={listing.card.title} />)}</div>
        <dl className="terms">
          <dt>Card</dt><dd>{listing.card.title}</dd>
          <dt>Details</dt><dd>{listing.card.subtitle || '—'}</dd>
          <dt>Grade</dt><dd>{listing.card.grade}{vault?.cert ? ` · cert ${vault.cert}` : ''}</dd>
          <dt>Vault status</dt><dd>{vault?.status ?? 'Not found in the vault'}</dd>
          <dt>Cost</dt><dd>{cost !== null ? money$(cost) : '—'}</dd>
          <dt>Est. value</dt><dd>{value !== null ? money$(value) : '—'}</dd>
        </dl>
        <p className="fine">Card details and photos come from Cardfolio and refresh each time you save.</p>
      </section>
    </div>
  </div>;
}

function toForm(l: Listing) {
  return { title: l.title, subtitle: l.subtitle, description: l.description, price: String(l.price), compareAtPrice: l.compareAtPrice === null ? '' : String(l.compareAtPrice), featured: l.featured };
}
