'use client';
import { useState } from 'react';
import { filterTeams,teamName,type Sport } from '@/lib/teams';
import type { UserMetadata } from '@/lib/user-preferences';
import { CLUB_TERMS } from '@/content/club-terms';
import { ClubTermsCheckbox } from './club-terms-checkbox';
export function ClubEnrollmentForm({preferences,locked}:{preferences:UserMetadata;locked:boolean}){
 const [primary,setPrimary]=useState(preferences.primary_team),[secondary,setSecondary]=useState(preferences.secondary_team),[slot,setSlot]=useState<'primary'|'secondary'>('primary'),[sport,setSport]=useState<Sport|'all'>('all'),[search,setSearch]=useState(''),[accepted,setAccepted]=useState(false),[busy,setBusy]=useState(false);
 const ready=Boolean(primary&&secondary&&primary!==secondary),results=filterTeams(sport,search);
 return <form action="/api/billing/checkout" method="post" onSubmit={()=>setBusy(true)}>
 <h3>{locked?'Your confirmed teams':'Confirm your Collector’s Club teams'}</h3><p className="fine">{locked?'Your one-time team selection has already been used. Contact support if something is incorrect.':'Review or change your primary and secondary team before joining. This is your one-time subscription team selection; it locks after successful payment.'}</p>
 <input type="hidden" name="primary_team" value={primary??''}/><input type="hidden" name="secondary_team" value={secondary??''}/>
 <div className="team-selections" role="group" aria-label="Subscription teams">{(['primary','secondary'] as const).map(key=><button type="button" key={key} className={`selection-slot ${slot===key?'active':''}`} aria-pressed={slot===key} disabled={locked||busy} onClick={()=>setSlot(key)}><span>{key==='primary'?'Primary team':'Secondary team'}</span><strong>{teamName(key==='primary'?primary:secondary)}</strong></button>)}</div>
 {!locked&&<section className="team-picker" aria-label="Choose subscription teams"><div className="sport-filters" role="group" aria-label="Filter teams by sport">{(['all','nfl','nba'] as const).map(value=><button type="button" key={value} aria-pressed={sport===value} disabled={busy} onClick={()=>setSport(value)}>{value==='all'?'All sports':value.toUpperCase()}</button>)}</div><label>Find your {slot} team<input type="search" value={search} disabled={busy} onChange={event=>setSearch(event.target.value)} placeholder="City, team, or abbreviation…"/></label><p className="fine" role="status">{results.length} teams</p><div className="team-results">{results.map(team=>{const selected=(slot==='primary'?primary:secondary)===team.id,other=(slot==='primary'?secondary:primary)===team.id;return <button type="button" className={`team-option ${selected?'selected':''}`} key={team.id} aria-pressed={selected} disabled={other||busy} onClick={()=>slot==='primary'?setPrimary(team.id):setSecondary(team.id)}><span className={`sport-badge ${team.sport}`}>{team.abbreviation}</span><span><strong>{team.name}</strong><small>{team.sport.toUpperCase()}{other?' · Your other pick':''}</small></span></button>;})}</div></section>}
 <ClubTermsCheckbox checked={accepted} onChange={setAccepted}/><p className="fine">Bronze renews monthly. You’ll review the recurring price and payment details on Stripe.</p><button className="button" disabled={!ready||!accepted||busy||!CLUB_TERMS.published}>{busy?'Opening checkout…':'Accept & continue to Stripe ↗'}</button>
 </form>;
}
