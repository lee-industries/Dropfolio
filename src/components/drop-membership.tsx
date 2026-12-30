import Link from 'next/link';
import { dropMembership } from '@/lib/drop-profile';
import { TeamBadge } from './team-badge';
import type { UserMetadata } from '@/lib/user-preferences';
export function DropMembership({ preferences }: { preferences: UserMetadata }) {
  const membership = dropMembership();
  return <section className="tier-bar" aria-label="Your Dropfolio membership">
    <div className="tier-team-icons" role="group" aria-label="Your favorite teams"><TeamBadge id={preferences.primary_team} preference="Primary" /><TeamBadge id={preferences.secondary_team} preference="Secondary" /></div>
    <h1>{membership.tier}</h1>
    <Link className="tier-details-link" href="/settings#drop-tier">Tier details <span aria-hidden="true">↗</span></Link>
  </section>;
}
