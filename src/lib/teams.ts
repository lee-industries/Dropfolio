export type Sport = 'nfl' | 'nba';
export interface Team { id: string; sport: Sport; name: string; abbreviation: string }
const names: Record<Sport, string> = {
  nfl: 'ari|Arizona Cardinals;atl|Atlanta Falcons;bal|Baltimore Ravens;buf|Buffalo Bills;car|Carolina Panthers;chi|Chicago Bears;cin|Cincinnati Bengals;cle|Cleveland Browns;dal|Dallas Cowboys;den|Denver Broncos;det|Detroit Lions;gb|Green Bay Packers;hou|Houston Texans;ind|Indianapolis Colts;jax|Jacksonville Jaguars;kc|Kansas City Chiefs;lv|Las Vegas Raiders;lac|Los Angeles Chargers;lar|Los Angeles Rams;mia|Miami Dolphins;min|Minnesota Vikings;ne|New England Patriots;no|New Orleans Saints;nyg|New York Giants;nyj|New York Jets;phi|Philadelphia Eagles;pit|Pittsburgh Steelers;sf|San Francisco 49ers;sea|Seattle Seahawks;tb|Tampa Bay Buccaneers;ten|Tennessee Titans;was|Washington Commanders',
  nba: 'atl|Atlanta Hawks;bos|Boston Celtics;bkn|Brooklyn Nets;cha|Charlotte Hornets;chi|Chicago Bulls;cle|Cleveland Cavaliers;dal|Dallas Mavericks;den|Denver Nuggets;det|Detroit Pistons;gsw|Golden State Warriors;hou|Houston Rockets;ind|Indiana Pacers;lac|Los Angeles Clippers;lal|Los Angeles Lakers;mem|Memphis Grizzlies;mia|Miami Heat;mil|Milwaukee Bucks;min|Minnesota Timberwolves;nop|New Orleans Pelicans;nyk|New York Knicks;okc|Oklahoma City Thunder;orl|Orlando Magic;phi|Philadelphia 76ers;phx|Phoenix Suns;por|Portland Trail Blazers;sac|Sacramento Kings;sas|San Antonio Spurs;tor|Toronto Raptors;uta|Utah Jazz;was|Washington Wizards',
};
export const TEAMS: Team[] = Object.entries(names).flatMap(([sport, rows]) => rows.split(';').map(row => {
  const [code, name] = row.split('|');
  return { id: `${sport}:${code}`, sport: sport as Sport, name, abbreviation: code.toUpperCase() };
})).sort((a, b) => a.name.localeCompare(b.name));
export const teamName = (id: string | null) => TEAMS.find(team => team.id === id)?.name ?? id ?? 'Not selected';
export function filterTeams(sport: Sport | 'all', search: string) {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return TEAMS.filter(team => (sport === 'all' || team.sport === sport) && words.every(word => `${team.name} ${team.abbreviation} ${team.sport}`.toLowerCase().includes(word)));
}
