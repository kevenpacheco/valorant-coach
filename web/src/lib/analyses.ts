import { useQuery } from '@tanstack/react-query';
import { api } from './api.ts';
import { useMockEmpty } from './mock.ts';
import { mergeMatches } from './riot.ts';
import type { MatchListItem, RiotMatchSummary } from './types.ts';

/** As Partidas são reais; o status da Análise ainda é fictício. */
export function useMatches() {
  const empty = useMockEmpty();
  return useQuery({
    queryKey: ['matches', { empty }],
    queryFn: async (): Promise<MatchListItem[]> => (empty ? [] : mergeMatches(await api<RiotMatchSummary[]>('GET', '/api/matches'))),
  });
}

/** A Partida em destaque: a mais nova com a Análise pronta (a lista vem da mais nova para a mais antiga). */
export function latestAnalysed(matches: MatchListItem[]) {
  return matches.find((match) => match.status === 'ready');
}
