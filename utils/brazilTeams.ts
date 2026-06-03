export type FavoriteTeamLeague = 'serie_a' | 'serie_b';

export interface BrazilianTeamOption {
  id: string;
  name: string;
  shortName: string;
  badgeUrl: string;
  league: FavoriteTeamLeague;
}

const LEAGUES: Array<{ id: string; league: FavoriteTeamLeague; label: string }> = [
  { id: 'bra.1', league: 'serie_a', label: 'Serie A' },
  { id: 'bra.2', league: 'serie_b', label: 'Serie B' },
];

const API_BASE_URL = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues';

function normalizeRefUrl(ref: string): string {
  return ref.replace('http://', 'https://');
}

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(normalizeRefUrl(url));
  if (!response.ok) {
    throw new Error(`Falha ao consultar ${url}`);
  }
  return response.json();
}

function parseLeagueTeams(teams: any[], league: FavoriteTeamLeague): BrazilianTeamOption[] {

  return teams
    .map((team: any) => {
      const badgeUrl = team?.logos?.[0]?.href;
      const name = team?.displayName;
      if (!name || !badgeUrl) return null;

      return {
        id: String(team?.id ?? name),
        name: String(name),
        shortName: String(team?.shortDisplayName ?? name),
        badgeUrl: String(badgeUrl),
        league,
      } as BrazilianTeamOption;
    })
    .filter((team: BrazilianTeamOption | null): team is BrazilianTeamOption => team !== null);
}

async function fetchLeagueTeams(leagueId: string, league: FavoriteTeamLeague): Promise<BrazilianTeamOption[]> {
  const root = await fetchJson(`${API_BASE_URL}/${leagueId}/standings?lang=pt&region=br`);
  const standingsList = await fetchJson(root?.$ref);
  const standingsGroupRef = standingsList?.items?.[0]?.$ref;
  if (!standingsGroupRef) {
    throw new Error(`Falha ao consultar ${leagueId}`);
  }

  const standingsGroup = await fetchJson(standingsGroupRef);
  const entries = Array.isArray(standingsGroup?.standings) ? standingsGroup.standings : [];
  const teamRefs = entries
    .map((entry: any) => entry?.team?.$ref)
    .filter((ref: string | undefined): ref is string => Boolean(ref));

  const rawTeams = await Promise.all(teamRefs.map((teamRef: string) => fetchJson(teamRef)));
  const teams = parseLeagueTeams(rawTeams, league);
  const uniqueByName = new Map<string, BrazilianTeamOption>();

  for (const team of teams) {
    if (!uniqueByName.has(team.name)) {
      uniqueByName.set(team.name, team);
    }
  }

  return Array.from(uniqueByName.values()).slice(0, 20);
}

export async function fetchBrazilSeriesATeamsAndBTeams(): Promise<BrazilianTeamOption[]> {
  const results = await Promise.allSettled(LEAGUES.map((item) => fetchLeagueTeams(item.id, item.league)));

  const fulfilled = results
    .filter((item): item is PromiseFulfilledResult<BrazilianTeamOption[]> => item.status === 'fulfilled')
    .map((item) => item.value);

  if (fulfilled.length === 0) {
    throw new Error('Falha ao carregar os times da Serie A e Serie B');
  }

  const merged = fulfilled.flat();
  const uniqueByName = new Map<string, BrazilianTeamOption>();

  for (const team of merged) {
    if (!uniqueByName.has(team.name)) {
      uniqueByName.set(team.name, team);
    }
  }

  const leagueOrder: Record<FavoriteTeamLeague, number> = {
    serie_a: 0,
    serie_b: 1,
  };

  return Array.from(uniqueByName.values()).sort((a, b) => {
    const leagueDiff = leagueOrder[a.league] - leagueOrder[b.league];
    if (leagueDiff !== 0) return leagueDiff;
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}
