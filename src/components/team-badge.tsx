'use client';
import { useState } from 'react';
import { TEAMS } from '@/lib/teams';

export function TeamBadge({ id, preference }: { id: string | null; preference: 'Primary' | 'Secondary' }) {
  const [failed, setFailed] = useState(false);
  const team = TEAMS.find(team => team.id === id);
  if (!team) return null;
  const codes: Record<string, string> = { gsw: 'gs', nyk: 'ny', nop: 'no', sas: 'sa', uta: 'utah', was: 'wsh' };
  const code = team.id.split(':')[1];
  const imageCode = team.sport === 'nba' ? codes[code] ?? code : code === 'was' ? 'wsh' : code;
  const label = `${preference} team: ${team.name}`;
  return <span className="tier-team-badge" title={label}>
    {failed ? <span role="img" aria-label={label}>{team.abbreviation}</span> : <img src={`https://a.espncdn.com/i/teamlogos/${team.sport}/500/${imageCode}.png`} alt={label} width={36} height={36} onError={() => setFailed(true)} />}
  </span>;
}
