'use client';
import { useState, type FormEvent } from 'react';
import { DEFAULT_PASSWORD, DEFAULT_USER } from '@/lib/admin-defaults';

export function AdminLogin({ showDefault }: { showDefault: boolean }) {
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user, password }) });
    if (response.ok) { window.location.replace('/admin'); return; }
    setError((await response.json().catch(() => ({}))).error ?? 'Sign-in failed.');
    setBusy(false);
  }

  return <form className="panel login-form" onSubmit={e => void submit(e)}>
    <h1>Admin</h1>
    <label>Username<input required autoComplete="username" value={user} onChange={e => setUser(e.target.value)} /></label>
    <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
    <button className="button wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    {error && <p className="notice error">{error}</p>}
    {showDefault && <p className="fine">Example login (development only): <code>{DEFAULT_USER}</code> / <code>{DEFAULT_PASSWORD}</code>. Set ADMIN_USER and ADMIN_PASSWORD to change it.</p>}
  </form>;
}
