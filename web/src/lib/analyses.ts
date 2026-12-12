import { useQuery } from '@tanstack/react-query';
import { mockMatches } from '../mocks/analyses.ts';
import { useMockEmpty } from './mock.ts';
import type { MatchListItem } from './types.ts';

/** Dados fictícios por enquanto: na integração, troque só o queryFn pela chamada à API. */
export function useMatches() {
  const empty = useMockEmpty();
  return useQuery({
    queryKey: ['matches', { empty }],
    queryFn: async (): Promise<MatchListItem[]> => (empty ? [] : mockMatches),
  });
}

/** A Partida em destaque: a mais nova com a Análise pronta (a lista vem da mais nova para a mais antiga). */
export function latestAnalysed(matches: MatchListItem[]) {
  return matches.find((match) => match.status === 'ready');
}
