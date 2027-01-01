import { SupportContact } from '@/components/support-contact';
import { syncMembership } from '@/lib/server/billing';
import { LookingForForm } from '@/components/looking-for-form';
import { dropMembership, lookingFor } from '@/lib/drop-profile';
import { requireOnboardedUser } from '@/lib/server/access';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import { readPreferences } from '@/lib/user-preferences';
import { onboardingState } from '@/lib/onboarding';
import { teamName } from '@/lib/teams';
export const dynamic = 'force-dynamic';
export default async function SettingsPage() {
  const user = await requireOnboardedUser();
  let verified;try{verified=await syncMembership(user.id);}catch{}
  const membership = {...dropMembership(),tier:verified?.tier??'Membership unavailable'};
  const state = onboardingState(user.privateMetadata);
  const preferences = readPreferences(user.publicMetadata);
  const email = user.emailAddresses.find(address => address.id === user.primaryEmailAddressId)?.emailAddress;
  return <><SiteHeader /><main className="profile-shell"><p className="eyebrow">Your corner of Dropfolio</p><h1>Profile & settings</h1><section className="profile-panel"><h2>Collector profile</h2><dl className="profile-data"><dt>Name</dt><dd>{user.firstName} {user.lastName}</dd><dt>Email</dt><dd>{email ?? 'Not set'}</dd><dt>Primary team</dt><dd>{teamName(preferences.primary_team)}</dd><dt>Secondary team</dt><dd>{teamName(preferences.secondary_team)}</dd></dl><LookingForForm initial={lookingFor(user.privateMetadata)} /><Link href="/account" className="button ghost">Manage account & security</Link></section><section id="drop-tier" className="profile-panel tier-details-panel"><p className="eyebrow">Your membership</p><h2>{membership.tier}{verified && !verified.active ? ' · Free' : ''}</h2><p className="muted">{verified?.active ? 'Your Bronze subscription includes three team-focused cards each month with free shipping.' : 'Rookie access is free. Upgrade to Collector’s Club Bronze for three team-focused cards each month with free shipping.'}</p><Link className="button" href="/membership">{verified?.active ? 'Manage subscription' : 'Upgrade to Bronze'} →</Link><dl className="profile-data"><dt>Drops received</dt><dd>{membership.dropsReceived}</dd></dl></section><section className="profile-panel token-panel"><div><p className="eyebrow">A little room for loyalty issues</p><h2>{state.tokens} bandwagon {state.tokens === 1 ? 'token' : 'tokens'}</h2><p className="muted">Every collector starts with one token for a future team switch. Yours stays put until team jumping opens.</p></div><button className="button" disabled aria-describedby="jump-note">Jump teams</button><p id="jump-note" className="fine">Coming soon. No tokens can be used yet.</p></section><SupportContact /><Link className="button" href="/drops">View drops →</Link></main><SiteFooter /></>;
}
