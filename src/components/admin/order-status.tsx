'use client';
import { useState } from 'react';
import { ORDER_STATUSES, ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/drops';
import { adminFetch } from './admin-chrome';

export function OrderStatusSelect({ id, status }: { id: string; status: OrderStatus }) {
  const [value, setValue] = useState(status);
  const [state, setState] = useState<'' | 'saving' | 'saved' | 'error'>('');
  async function change(next: OrderStatus) {
    const before = value;
    setValue(next); setState('saving');
    try { await adminFetch(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) }); setState('saved'); }
    catch { setValue(before); setState('error'); }
  }
  return <div className="order-status">
    <select value={value} className={`status-${value}`} onChange={e => void change(e.target.value as OrderStatus)} disabled={state === 'saving'}>
      {ORDER_STATUSES.map(s => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
    </select>
    {state === 'saved' && <span className="ok-text">Saved</span>}
    {state === 'error' && <span className="error-text">Not saved</span>}
  </div>;
}
