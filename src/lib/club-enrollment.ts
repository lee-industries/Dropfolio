import { CLUB_TERMS } from '../content/club-terms';
import { validateTeamChoices } from './onboarding';
export function validateTermsAcceptance(input: {termsAccepted?:unknown;termsVersion?:unknown}) {
  if(input.termsAccepted!==true||input.termsVersion!==CLUB_TERMS.version)throw Error('Read and accept the current Collector’s Club Terms and Conditions.');
  return {version:CLUB_TERMS.version};
}
export function validateEnrollment(input:unknown) {
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Review your teams and accept the terms.');
  const data=input as Record<string,unknown>;
  if(Object.keys(data).some(key=>!['primary_team','secondary_team','termsAccepted','termsVersion'].includes(key)))throw Error('Unexpected enrollment field.');
  const teams=validateTeamChoices({primary_team:data.primary_team,secondary_team:data.secondary_team});
  validateTermsAcceptance(data);
  return {...teams,termsVersion:CLUB_TERMS.version,termsAccepted:true as const};
}
