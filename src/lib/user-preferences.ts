export interface UserMetadata {
  primary_team: string | null;
  secondary_team: string | null;
}

// Versioned-in-source identifiers. Display names can change without changing stored IDs.
const teams = {
  nba: 'atl bos bkn cha chi cle dal den det gsw hou ind lac lal mem mia mil min nop nyk okc orl phi phx por sac sas tor uta was',
  nfl: 'ari atl bal buf car chi cin cle dal den det gb hou ind jax kc lv lac lar mia min ne no nyg nyj phi pit sf sea tb ten was',
  mlb: 'ari atl bal bos chc chw cin cle col det hou kc laa lad mia mil min nym nyy ath phi pit sd sea sf stl tb tex tor was',
  nhl: 'ana bos buf car cbj cgy chi col dal det edm fla lak min mtl njd nsh nyi nyr ott phi pit sea sj stl tb tor uta van vgk wpg was',
};
export const TEAM_IDS: ReadonlySet<string> = new Set(Object.entries(teams).flatMap(([league, ids]) => ids.split(' ').map(id => `${league}:${id}`)));

export function readPreferences(metadata: Record<string, unknown>): UserMetadata {
  // Preserve previously saved strings, including retired identifiers; never initialize by writing.
  return {
    primary_team: typeof metadata.primary_team === 'string' ? metadata.primary_team : null,
    secondary_team: typeof metadata.secondary_team === 'string' ? metadata.secondary_team : null,
  };
}
export function validatePreferencePatch(input: unknown): Partial<UserMetadata> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Expected a preferences object.');
  const entries = Object.entries(input);
  if (!entries.length) throw new Error('Provide at least one team preference.');
  const patch: Partial<UserMetadata> = {};
  for (const [key, value] of entries) {
    if (key !== 'primary_team' && key !== 'secondary_team') throw new Error('Only primary_team and secondary_team may be updated.');
    if (value !== null && (typeof value !== 'string' || !TEAM_IDS.has(value))) throw new Error('Use a supported stable team identifier, such as nba:hou, or null.');
    patch[key] = value as string | null;
  }
  return patch;
}
