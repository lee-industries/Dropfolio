'use client';
import { useState } from 'react';
import type { Drop } from '@/lib/drops';
import { adminFetch } from './admin-chrome';

/** Starts a draft set with sensible default terms; everything is editable before it's published. */
export function NewDropButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function create() {
    setBusy(true); setError('');
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const end = new Date(start.getTime() + 3 * 86400_000);
    try {
      const { drop } = await adminFetch<{ drop: Drop }>('/api/admin/drops', {
        method: 'POST',
        body: JSON.stringify({ title: 'New set', description: '', price: 100, mysteryPrice: 25, mysteryHours: 48, saleStartsAt: start.toISOString(), saleEndsAt: end.toISOString() }),
      });
      window.location.assign(`/admin/drops/${drop.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the set.');
      setBusy(false);
    }
  }
  return <div>
    <button className="button" onClick={() => void create()} disabled={busy}>{busy ? 'Creating…' : '+ New set'}</button>
    {error && <p className="notice error">{error}</p>}
  </div>;
}
