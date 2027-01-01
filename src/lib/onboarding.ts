import { verifiedPrimaryEmail, type EmailAccount } from './account-email';
import { validateLookingFor } from './drop-profile';
import { TEAMS } from './teams';
export function onboardingState(metadata: Record<string, unknown>) {
  return {
    complete: metadata.onboarding_completed === true,
  };
}
export function validateOnboarding(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Provide your profile and teams.');
  const data = input as Record<string, unknown>;
  if (Object.keys(data).some(key => !['username', 'firstName', 'lastName', 'primary_team', 'secondary_team', 'lookingFor', 'plan', 'termsAccepted', 'termsVersion'].includes(key))) throw new Error('Unexpected profile field.');
  if (typeof data.firstName !== 'string' || !data.firstName.trim() || data.firstName.trim().length > 80) throw new Error('Enter a first name of 1–80 characters.');
  if (typeof data.lastName !== 'string' || data.lastName.trim().length > 80) throw new Error('Last name must be 80 characters or fewer.');
  for (const key of ['primary_team', 'secondary_team']) {
    if (!TEAMS.some(team => team.id === data[key])) throw new Error('Choose a primary and secondary NFL or NBA team.');
  }
  if (data.primary_team === data.secondary_team) throw new Error('Choose two different teams.');
  if (data.plan !== undefined && data.plan !== 'rookie' && data.plan !== 'bronze') throw new Error('Choose Rookie or Bronze.');
  const username = data.username === undefined ? undefined : typeof data.username === 'string' ? data.username.trim() : null;
  if (username === null || (username && !/^[A-Za-z0-9_]{3,30}$/.test(username))) throw new Error('Use 3–30 letters, numbers, or underscores for your username.');
  return { username, termsAccepted:data.termsAccepted,termsVersion:data.termsVersion,plan: data.plan === 'bronze' ? 'bronze' : 'rookie', lookingFor: validateLookingFor(data.lookingFor ?? ''), firstName: data.firstName.trim(), lastName: data.lastName.trim(), primary_team: data.primary_team as string, secondary_team: data.secondary_team as string };
}

export function hasCompletedOnboarding(user: EmailAccount & { publicMetadata: Record<string, unknown>; privateMetadata: Record<string, unknown> }) {
  const { primary_team, secondary_team } = user.publicMetadata;
  return Boolean(verifiedPrimaryEmail(user)) && onboardingState(user.privateMetadata).complete
    && typeof primary_team === 'string' && TEAMS.some(team => team.id === primary_team)
    && typeof secondary_team === 'string' && TEAMS.some(team => team.id === secondary_team)
    && primary_team !== secondary_team;
}

export function resumableTeamPreferences(metadata: Record<string, unknown>) {
  const primary_team = TEAMS.some(team => team.id === metadata.primary_team) ? metadata.primary_team as string : null;
  const secondary_team = TEAMS.some(team => team.id === metadata.secondary_team) && metadata.secondary_team !== primary_team ? metadata.secondary_team as string : null;
  return { primary_team, secondary_team };
}

export function validateTeamChoices(input: unknown): { primary_team: string; secondary_team: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Choose two favorite teams.');
  const data = input as Record<string, unknown>;
  if (Object.keys(data).some(key => !['primary_team', 'secondary_team'].includes(key))) throw new Error('Only favorite team choices may be updated.');
  for (const key of ['primary_team', 'secondary_team']) {
    if (typeof data[key] !== 'string' || !TEAMS.some(team => team.id === data[key])) throw new Error('Choose a primary and secondary NFL or NBA team.');
  }
  if (data.primary_team === data.secondary_team) throw new Error('Choose two different teams.');
  return { primary_team: data.primary_team as string, secondary_team: data.secondary_team as string };
}
