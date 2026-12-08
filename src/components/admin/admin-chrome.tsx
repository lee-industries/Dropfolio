'use client';

/** The admin's top bar: sections, a link to the storefront, and sign out. */
export function AdminHeader({ current, defaultLogin }: { current: 'sets' | 'inventory' | 'listings' | 'orders'; defaultLogin: boolean }) {
  return <>
    <header className="admin-header">
      <a className="logo" href="/admin"><span className="logo-mark" aria-hidden="true">◆</span>Dropfolio <small>admin</small></a>
      <nav>
        <a href="/admin" aria-current={current === 'sets' ? 'page' : undefined}>Sets</a>
        <a href="/admin/inventory" aria-current={current === 'inventory' ? 'page' : undefined}>Inventory</a>
        <a href="/admin/listings" aria-current={current === 'listings' ? 'page' : undefined}>Shop listings</a>
        <a href="/admin/orders" aria-current={current === 'orders' ? 'page' : undefined}>Orders</a>
        <a href="/" target="_blank" rel="noreferrer">Storefront ↗</a>
        <button type="button" className="link" onClick={() => void fetch('/api/admin/logout', { method: 'POST' }).finally(() => window.location.replace('/admin/login'))}>Sign out</button>
      </nav>
    </header>
    {defaultLogin && <p className="notice warn admin-warn">The admin is using the built-in example login. Set ADMIN_USER and ADMIN_PASSWORD before going live.</p>}
  </>;
}

export async function adminFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init.headers } });
  if (response.status === 401) { window.location.replace('/admin/login'); throw new Error('Please sign in again.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? `Something went wrong (error ${response.status}).`);
  return result as T;
}
