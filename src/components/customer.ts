'use client';
import { useEffect, useState } from 'react';

/** The customer's name and email, remembered on this device so they don't retype them for every bid or pull. */
export function useCustomer() {
  const [customer, setCustomer] = useState({ name: '', email: '' });
  useEffect(() => {
    try { setCustomer(c => ({ ...c, ...JSON.parse(localStorage.getItem('dropfolio-customer') ?? '{}') })); } catch { /* first visit */ }
  }, []);
  const update = (patch: Partial<typeof customer>) => setCustomer(c => {
    const next = { ...c, ...patch };
    try { localStorage.setItem('dropfolio-customer', JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });
  return [customer, update] as const;
}

export async function post<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? `Something went wrong (error ${response.status}).`);
  return result as T;
}
