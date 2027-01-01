'use client';
import { CLUB_TERMS } from '@/content/club-terms';
import { ClubTermsCheckbox } from './club-terms-checkbox';
import { LOOKING_FOR_LIMIT } from '@/lib/drop-profile';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { savePrelaunchTeams } from '@/app/onboarding/teams/actions';
import { completeOnboarding } from '@/app/onboarding/actions';
import { filterTeams, teamName, type Sport } from '@/lib/teams';
import type { UserMetadata } from '@/lib/user-preferences';

export function ProfileWizard({ firstName, lastName, preferences, lookingFor, completionUrl = '/settings', editTeams = false, bronzePriceLabel = null, email = '', comingSoon = false, username = '' }: { username?: string; comingSoon?: boolean; firstName: string; lastName: string; preferences: UserMetadata; lookingFor: string; completionUrl?: '/settings' | '/coming-soon'; editTeams?: boolean; bronzePriceLabel?: string | null; email?: string }) {
  const router = useRouter();
  const [acceptedTerms,setAcceptedTerms]=useState(false);
  const [plan, setPlan] = useState<'rookie' | 'bronze'>('rookie');
  const [step, setStep] = useState(0);
  const [note, setNote] = useState(lookingFor);
  const [handle, setHandle] = useState(username);
  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const [primary, setPrimary] = useState(preferences.primary_team);
  const [secondary, setSecondary] = useState(preferences.secondary_team);
  const [slot, setSlot] = useState<'primary' | 'secondary'>(preferences.primary_team ? 'secondary' : 'primary');
  const [sport, setSport] = useState<Sport | 'all'>('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const results = filterTeams(sport, search);
  const ready = Boolean(primary && secondary && primary !== secondary);
  const locked = !editTeams && (slot === 'primary' ? !!preferences.primary_team : !!preferences.secondary_team);
  function go(next: number) { setError(''); setStep(next); setTimeout(() => heading.current?.focus(), 0); }
  async function finish() {
    setBusy(true); setError('');
    try {
      const result = editTeams ? await savePrelaunchTeams({ primary_team: primary, secondary_team: secondary }) : await completeOnboarding({ username: handle, firstName: first, lastName: last, lookingFor: note, primary_team: primary, secondary_team: secondary, plan,termsAccepted:acceptedTerms,termsVersion:CLUB_TERMS.version });
      if (!result.ok) { setError(result.error ?? 'Please try again.'); return; }
      router.replace(!editTeams && !comingSoon && plan === 'bronze' ? '/membership?from=onboarding' : completionUrl); router.refresh();
    } catch { setError('Connection interrupted. Please try saving again.'); }
    finally { setBusy(false); }
  }
  return <>
    <p className="eyebrow">{editTeams ? 'Your Dropfolio favorites' : 'Welcome to Dropfolio'}</p>
    {!editTeams && <ol className="wizard-steps" aria-label="Profile progress">{(comingSoon ? ['Teams', 'Profile', 'Review'] : ['Teams', 'Profile', 'Review', 'Membership']).map((name, i) => <li key={name} aria-current={step === i ? 'step' : undefined}><span>{i + 1}</span>{name}</li>)}</ol>}
    <h1 ref={heading} tabIndex={-1}>{editTeams ? 'Your teams. Your next drop.' : ['Who’s your team?', 'Make yourself at home.', 'Your starting lineup.', 'Choose your membership.'][step]}</h1>
    {step === 1 && <form className="profile-panel" onSubmit={event => { event.preventDefault(); go(2); }}><p className="muted">Start with a name for your collector profile. You can manage your account details later.</p><label>Email<input type="email" value={email} disabled autoComplete="email" /><span className="fine">Your verified account email.</span></label><label>Username <span className="fine">Optional · your collector name</span><input autoComplete="nickname" minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" value={handle} onChange={event => setHandle(event.target.value)} /><span className="fine">3–30 letters, numbers, or underscores.</span></label><div className="field-row"><label>First name<input autoComplete="given-name" required maxLength={80} value={first} onChange={event => setFirst(event.target.value)} /></label><label>Last name <span className="fine">Optional</span><input autoComplete="family-name" maxLength={80} value={last} onChange={event => setLast(event.target.value)} /></label></div><label>Collection notes <span className="fine">Optional · help us find cards you’ll love</span><textarea rows={3} maxLength={LOOKING_FOR_LIMIT} aria-describedby="onboarding-note-count" value={note} onChange={event => setNote(event.target.value)} placeholder="2000s NBA, NFL WRs, favorite players, sets, or parallels…" /><span id="onboarding-note-count" className="fine note-count">{note.length}/{LOOKING_FOR_LIMIT} characters</span></label><div className="wizard-actions"><button type="button" className="button ghost" onClick={() => go(0)}>← Edit teams</button><button className="button" disabled={!first.trim()}>Review profile →</button></div></form>}
    {step === 0 && <>
      <p className="lead">{editTeams ? 'Update your two favorite NFL or NBA teams before launch. Mix sports if you like.' : 'Your primary is your ride-or-die. Your secondary is the other team you follow. Pick two different NFL or NBA teams—mix sports if you like.'}</p>
      <div className="team-selections" role="group" aria-label="Choose which team to pick">{(['primary', 'secondary'] as const).map(key => <button type="button" className={`selection-slot ${slot === key ? 'active' : ''}`} aria-pressed={slot === key} key={key} onClick={() => setSlot(key)}><span>{key === 'primary' ? '01 · Primary team' : '02 · Secondary team'}</span><strong>{teamName(key === 'primary' ? primary : secondary)}</strong><small>{editTeams ? 'Select to change your pick' : preferences[`${key}_team`] ? 'Saved preference · kept for you' : 'Select to choose a team'}</small></button>)}</div>
      <section className="profile-panel team-picker" aria-label={`${slot} team picker`}>
        <div className="sport-filters" role="group" aria-label="Filter teams by sport">{(['all', 'nfl', 'nba'] as const).map(value => <button type="button" key={value} aria-pressed={sport === value} onClick={() => setSport(value)}>{value === 'all' ? 'All sports · 62' : value === 'nfl' ? 'NFL · Football' : 'NBA · Basketball'}</button>)}</div>
        <label htmlFor="team-search">Find your {slot} team<input id="team-search" type="search" placeholder="Search city, team, or abbreviation…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="result-heading"><span role="status">{results.length} teams · A–Z</span>{(search || sport !== 'all') && <button className="link" type="button" onClick={() => { setSearch(''); setSport('all'); }}>Clear filters</button>}</div>
        {locked && <p className="notice">Your saved {slot} team is preserved. Choose the other slot to complete your lineup.</p>}
        <div className="team-results" role="group" aria-label={`Choose ${slot} team`}>{results.map(team => {
          const selected = (slot === 'primary' ? primary : secondary) === team.id;
          const other = (slot === 'primary' ? secondary : primary) === team.id;
          return <button type="button" key={team.id} className={`team-option ${selected ? 'selected' : ''}`} aria-pressed={selected} disabled={locked || other} onClick={() => { if (slot === 'primary') { setPrimary(team.id); if (!secondary) setSlot('secondary'); } else setSecondary(team.id); }}><span className={`sport-badge ${team.sport}`}>{team.abbreviation}</span><span><strong>{team.name}</strong><small>{team.sport.toUpperCase()} {other ? '· Your other pick' : selected ? '· Selected' : ''}</small></span>{selected && <span aria-hidden="true">✓</span>}</button>;
        })}</div>
        {!results.length && <p className="empty">No matches. Try a city, nickname, or abbreviation, or clear the filters.</p>}
      </section>

      <div className="wizard-actions">{editTeams ? <><Link className="button ghost" href="/coming-soon">Cancel</Link><button className="button" disabled={busy || !ready} onClick={() => void finish()}>{busy ? 'Saving…' : 'Save favorite teams'}</button></> : <><button className="button" disabled={!ready} onClick={() => go(1)}>Next: your profile →</button></>}</div>
    </>}
    {step === 2 && <section className="profile-panel"><p className="muted">Review your profile and team preferences.</p><dl className="profile-data"><dt>Username</dt><dd>{handle || 'Not set'}</dd><dt>Name</dt><dd>{first} {last}</dd><dt>Email</dt><dd>{email}</dd><dt>Collection notes</dt><dd>{note || 'Not set yet'}</dd><dt>Primary team</dt><dd>{teamName(primary)}</dd><dt>Secondary team</dt><dd>{teamName(secondary)}</dd></dl><p className="notice warn">You can review your team selections once more when joining Collector’s Club.</p>{comingSoon && <ClubTermsCheckbox checked={acceptedTerms} onChange={setAcceptedTerms}/>}<div className="wizard-actions"><button className="button ghost" disabled={busy} onClick={() => go(1)}>← Edit profile</button><button className="button" disabled={busy || !ready || (comingSoon && (!acceptedTerms || !CLUB_TERMS.published))} onClick={() => comingSoon ? void finish() : go(3)}>{busy ? 'Saving…' : comingSoon ? 'Finish setup' : 'Choose membership →'}</button></div></section>}
    {step === 3 && !comingSoon && <section className="profile-panel"><p>Start with a free Rookie account, or continue to Collector’s Club Bronze checkout.</p><div className="club-options"><label className="club-option"><input type="radio" name="membership" checked={plan === 'rookie'} onChange={() => setPlan('rookie')} /><strong>Rookie · Free</strong><span>Save your teams and explore the drops.</span></label><label className="club-option club-option-bronze"><input type="radio" name="membership" disabled={!bronzePriceLabel} checked={plan === 'bronze'} onChange={() => setPlan('bronze')} /><strong>Collector’s Club Bronze</strong><span>Three team-focused cards monthly. Free shipping. {bronzePriceLabel ? `${bronzePriceLabel} per month.` : 'Bronze is temporarily unavailable.'}</span></label></div><ClubTermsCheckbox checked={acceptedTerms} onChange={setAcceptedTerms}/><p className="fine">Bronze activates only after successful Stripe confirmation. Canceling checkout leaves you on Rookie.</p><div className="wizard-actions"><button className="button ghost" disabled={busy} onClick={() => go(2)}>← Review profile</button><button className="button" disabled={busy || !ready || !acceptedTerms || !CLUB_TERMS.published} onClick={() => void finish()}>{busy ? 'Saving…' : plan === 'bronze' ? 'Save & continue to Bronze' : 'Finish with Rookie'}</button></div></section>}
    {error && <p role="alert" className="notice error">{error}</p>}
  </>;
}
