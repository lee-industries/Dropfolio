'use client';
import { UserButton, UserProfile, useUser } from '@clerk/nextjs';
import { useEffect } from 'react';
import { readPreferences } from '@/lib/user-preferences';
import { teamName } from '@/lib/teams';

function ProfileIcon() { return <span aria-hidden="true">◆</span>; }
function DropfolioProfile() {
  const { user, isLoaded } = useUser();
  // Onboarding writes server-side; refresh Clerk's frontend user when this panel opens.
  const userId = user?.id;
  useEffect(() => { void user?.reload().catch(() => undefined); }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!isLoaded || !user) return <p>Loading your profile…</p>;
  const preferences = readPreferences(user.publicMetadata);
  return <section><h2>Dropfolio profile</h2><p>Your saved team preferences.</p><dl className="profile-data"><dt>Primary team</dt><dd>{teamName(preferences.primary_team)}</dd><dt>Secondary team</dt><dd>{teamName(preferences.secondary_team)}</dd></dl><p className="fine">Team changes will require bandwagon tokens when team jumping becomes available.</p><a className="button ghost" href="/settings">Open profile & settings</a></section>;
}
export function DropfolioUserButton() {
  return <UserButton><UserButton.UserProfilePage label="Dropfolio profile" url="dropfolio" labelIcon={<ProfileIcon />}><DropfolioProfile /></UserButton.UserProfilePage></UserButton>;
}
export function DropfolioAccountProfile() {
  return <UserProfile path="/account" routing="path"><UserProfile.Page label="Dropfolio profile" url="dropfolio" labelIcon={<ProfileIcon />}><DropfolioProfile /></UserProfile.Page></UserProfile>;
}
