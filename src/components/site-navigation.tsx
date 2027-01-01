import Link from 'next/link';
import type { ReactNode } from 'react';
import type { UserMetadata } from '@/lib/user-preferences';
import { dropMembership } from '@/lib/drop-profile';
import { TeamBadge } from './team-badge';

export function SiteNavigation({ preferences, complete = false, avatar, loading = false, comingSoon = false, membershipTier }: { preferences: UserMetadata | null; complete?: boolean; avatar?: ReactNode; loading?: boolean; comingSoon?: boolean; membershipTier?: string }) {
  const membership = { ...dropMembership(), ...(membershipTier ? {tier:membershipTier} : {}) };
  const logo = <Link className="logo header-logo" href="/"><img className="brand-nav-badge" src="/brand/dropfolio-profile.jpg" alt="" width={34} height={34} /><span className="brand-wordmark">Dropfolio</span></Link>;
  const teams = preferences && <div className="tier-team-icons header-favorites" role="group" aria-label="Your favorite teams"><TeamBadge key={preferences.primary_team} id={preferences.primary_team} preference="Primary" /><TeamBadge key={preferences.secondary_team} id={preferences.secondary_team} preference="Secondary" /></div>;
  const guest = <div className="header-guest-cta">{loading ? <span className="fine" role="status">Loading account…</span> : <><Link className="header-sign-in" href="/sign-in">Sign in</Link><Link className="header-sign-up" href="/sign-up">Sign up</Link></>}</div>;

  if (comingSoon) return <>
    <div className="header-left">{logo}</div>
    {preferences ? <div className="header-launch-controls">{teams}<div className="header-avatar">{avatar}</div></div> : guest}
  </>;

  return <>
    <div className="header-left">
      {logo}{teams}
      <nav className="header-primary-nav" aria-label="Main navigation"><Link href="/drops">View drops</Link></nav>
    </div>
    {preferences ? <>
      <span className="header-tier" aria-label={`Your tier: ${membership.tier}`}>{membership.tier === 'Collector’s Club Bronze' ? 'Bronze' : membership.tier}</span>
      <div className="header-actions"><Link className="header-tier-details" href={complete ? '/settings#drop-tier' : '/onboarding'}>{complete ? 'Tier details' : 'Finish setup'} <span aria-hidden="true">↗</span></Link><div className="header-avatar">{avatar}</div></div>
    </> : guest}
  </>;
}
