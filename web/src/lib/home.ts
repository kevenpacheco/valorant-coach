import { useQuery } from '@tanstack/react-query';
import { mockEmptyHome } from '../mocks/home.ts';
import { api } from './api.ts';
import { useMockEmpty } from './mock.ts';
import { mergeHome } from './riot.ts';
import type { HomeOverview, MatchSummary, RiotMatchSummary, RiotOverview } from './types.ts';

async function loadHome() {
  // Em sequência: a primeira chamada sincroniza com a HenrikDev e a segunda já lê o resultado.
  const overview = await api<RiotOverview>('GET', '/api/overview');
  return mergeHome(overview, await api<RiotMatchSummary[]>('GET', '/api/matches'));
}

/** Partidas, Conta Riot e Rank são reais; Foco, Erro mais recorrente e a etapa da Análise ainda são fictícios. */
export function useHomeOverview() {
  const empty = useMockEmpty();
  return useQuery({
    queryKey: ['home', { empty }],
    queryFn: async (): Promise<HomeOverview> => (empty ? mockEmptyHome : loadHome()),
  });
}

export type Result = 'win' | 'loss' | 'draw';

export function matchResult({ roundsWon, roundsLost }: MatchSummary): Result {
  if (roundsWon === roundsLost) return 'draw';
  return roundsWon > roundsLost ? 'win' : 'loss';
}

/** Médias das Partidas mostradas, arredondadas para inteiro. Espera pelo menos uma. */
export function averages(matches: MatchSummary[]) {
  const mean = (pick: (m: MatchSummary) => number) =>
    Math.round(matches.reduce((sum, m) => sum + pick(m), 0) / matches.length);
  return {
    kills: mean((m) => m.kills),
    deaths: mean((m) => m.deaths),
    assists: mean((m) => m.assists),
    acs: mean((m) => m.acs),
    hsPercent: mean((m) => m.hsPercent),
    isolatedDeaths: mean((m) => m.isolatedDeaths),
  };
}

/** Como a última Partida se compara com a média. */
export function trend(last: number, average: number, better: 'higher' | 'lower') {
  if (last === average) return { direction: 'flat', tone: 'neutral' } as const;
  const direction = last > average ? 'up' : 'down';
  const good = (direction === 'up') === (better === 'higher');
  return { direction, tone: good ? 'good' : 'bad' } as const;
}
