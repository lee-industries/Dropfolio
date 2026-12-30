'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { SUGGESTION_LIMIT, SUGGESTION_TOPICS, type SuggestionInput, type SuggestionTopic } from '@/lib/suggestions';

export function CollectorCornerView({ locked, initialCount = 0, needsOnboarding = false }: { locked: boolean; initialCount?: number; needsOnboarding?: boolean }) {
  const [topic, setTopic] = useState<SuggestionTopic>('Player');
  const [text, setText] = useState('');
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const sending = useRef(false);
  const submission = useRef<SuggestionInput | null>(null);
  return <section id="collectors-corner" tabIndex={-1} className={`collector-corner ${locked ? 'collector-corner-locked' : ''}`} aria-labelledby={locked ? 'collector-gate-title' : 'collector-corner-title'}>
    <div className="collector-corner-interior" {...(locked ? { inert: true, 'aria-hidden': true as const } : {})}>
      <div className="collector-corner-heading"><div><p className="eyebrow">Collector’s Corner</p><h2 id={locked ? undefined : 'collector-corner-title'}>What should drop next?</h2></div><div className="corner-counter"><strong aria-live="polite">{locked ? '—' : count.toLocaleString()}</strong><span>Your suggestions</span></div></div>
      {needsOnboarding ? <p className="corner-onboarding"><Link href="/onboarding">Finish your profile</Link> to suggest your next drop.</p> : <form className="corner-suggestion-form" onSubmit={async event => {
        event.preventDefault();
        if (locked || sending.current || !text.trim()) return;
        sending.current = true; setBusy(true); setMessage(''); setFailed(false);
        try {
          const trimmed = text.trim();
          if (!submission.current || submission.current.topic !== topic || submission.current.text !== trimmed) submission.current = { topic, text: trimmed, requestId: crypto.randomUUID() };
          const response = await fetch('/api/me/suggestions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submission.current) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error ?? 'Couldn’t save your suggestion. Please try again.');
          if (!Number.isSafeInteger(result.count) || result.count < 0) throw new Error('Couldn’t confirm your suggestion. Please try again.');
          setCount(result.count); setText(''); submission.current = null;
          setMessage('Thanks! Your suggestion is in.');
        } catch (error) { setFailed(true); setMessage(error instanceof Error && error.name !== 'TypeError' ? error.message : 'Connection interrupted. Please try again.'); }
        finally { sending.current = false; setBusy(false); }
      }}>
        <fieldset disabled={locked || busy}><legend className="sr-only">Suggest a player, team, or something else</legend><div className="corner-topics" role="group" aria-label="Suggestion topic">{SUGGESTION_TOPICS.map(value => <button key={value} type="button" aria-pressed={topic === value} onClick={() => setTopic(value)}>{value}</button>)}</div><label className="sr-only" htmlFor="suggestion-text">Your suggestion</label><textarea id="suggestion-text" required rows={3} maxLength={SUGGESTION_LIMIT} placeholder={topic === 'Player' ? 'Who do you want to see in the next drop?' : topic === 'Team' ? 'Which team are you collecting?' : 'What would you like in a future drop?'} value={text} onChange={event => setText(event.target.value)} aria-describedby="suggestion-count" /></fieldset>
        <div className="corner-form-footer"><span id="suggestion-count">{text.length}/{SUGGESTION_LIMIT}</span><button className="button" type="submit" disabled={locked || busy || !text.trim()}>{busy ? 'Sending…' : 'Submit'} <span aria-hidden="true">↗</span></button></div>
        {message && <p className={failed ? 'error-text corner-message' : 'ok-text corner-message'} role={failed ? 'alert' : 'status'}>{message}</p>}
      </form>}
    </div>
    {locked && <div className="collector-corner-gate"><div className="corner-gate-card"><h2 id="collector-gate-title">Help shape the next drop.</h2><p>Sign in and help pick what drops next.</p><div className="corner-gate-actions"><Link className="button" href="/sign-up">Join the corner ↗</Link><Link href="/sign-in">Sign in</Link></div></div></div>}
  </section>;
}
