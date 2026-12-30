'use client';
import { useState } from 'react';
import { LOOKING_FOR_LIMIT } from '@/lib/drop-profile';
import { useRouter } from 'next/navigation';
import { saveLookingFor } from '@/app/settings/actions';
export function LookingForForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  return <form className="looking-for-form" onSubmit={async event => {
    event.preventDefault(); setBusy(true); setMessage(''); setFailed(false);
    try {
      const result = await saveLookingFor(value);
      setFailed(!result.ok); setMessage(result.ok ? 'Collecting note saved.' : result.error ?? 'Unable to save.');
      if (result.ok) router.refresh();
    } catch { setFailed(true); setMessage('Connection interrupted. Please try again.'); }
    finally { setBusy(false); }
  }}><label htmlFor="looking-for">Looking for <span className="fine">A short wish list to help us pick cards when packing your drops.</span><textarea id="looking-for" rows={3} maxLength={LOOKING_FOR_LIMIT} aria-describedby="looking-for-count" value={value} onChange={event => setValue(event.target.value)} placeholder="Rockets rookies, Amen Thompson, and Prizm parallels. Collecting the 2023–24 set." /></label><span id="looking-for-count" className="fine note-count">{value.length}/{LOOKING_FOR_LIMIT} characters</span><button className="button ghost" disabled={busy}>{busy ? 'Saving…' : 'Save note'}</button>{message && <p role={failed ? 'alert' : 'status'} className={failed ? 'error-text' : 'ok-text'}>{message}</p>}</form>;
}
