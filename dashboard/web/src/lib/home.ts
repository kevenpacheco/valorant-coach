import { useQuery } from '@tanstack/react-query';
import { mockEmptyHome, mockHome } from '../mocks/home.ts';
import type { HomeOverview, MatchSummary } from './types.ts';

/** Dados fictícios por enquanto: na integração, troque só o queryFn pela chamada à API. */
export function useHomeOverview() {
  const empty = new URLSearchParams(window.location.search).get('mock') === 'empty';
  return useQuery({
    queryKey: ['home', { empty }],
    queryFn: async (): Promise<HomeOverview> => (empty ? mockEmptyHome : mockHome),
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
