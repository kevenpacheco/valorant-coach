import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from './api.ts';
import { mergeMatchDetail } from './riot.ts';
import { t } from '../i18n/index.ts';
import type { MatchDetail, RiotMatchDetail, RiotMatchSummary, RoundDeath, RoundResult, Side } from './types.ts';

async function loadMatch(id: string): Promise<MatchDetail | null> {
  try {
    const [detail, list] = await Promise.all([
      api<RiotMatchDetail>('GET', `/api/matches/${encodeURIComponent(id)}`),
      api<RiotMatchSummary[]>('GET', '/api/matches'),
    ]);
    return mergeMatchDetail(detail, list.findIndex((match) => match.id === id), list.length);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** Números, Rounds e mortes são reais; Relatórios e Mira ainda são fictícios. */
export function useMatchDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['match', id],
    queryFn: async (): Promise<MatchDetail | null> => (id ? loadMatch(id) : null),
  });
}

/** "04:16" vira 256 segundos. Aceita também H:MM:SS. */
export function parseTimestamp(timestamp: string): number {
  return timestamp.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0);
}

const HALF = 12;

/** Os lados jogados em cada metade da Partida. A prorrogação (R25 em diante) não entra. */
export function sideSpans(totalRounds: number, firstHalfSide: Side) {
  const second: Side = firstHalfSide === 'defense' ? 'attack' : 'defense';
  const spans = [{ side: firstHalfSide, from: 1, to: Math.min(HALF, totalRounds) }];
  if (totalRounds > HALF) spans.push({ side: second, from: HALF + 1, to: Math.min(HALF * 2, totalRounds) });
  return spans;
}

/** A legenda da faixa de Rounds: lados, V/D e em quantos Rounds perdidos você morreu. */
export function roundsLegend(rounds: RoundResult[], deaths: RoundDeath[], firstHalfSide: Side): string {
  const sides = sideSpans(rounds.length, firstHalfSide).map(({ side, from, to }) => t(`match.rounds.${side}`, { from, to }));
  if (rounds.length > HALF * 2) sides.push(t('match.rounds.overtime'));

  const lost = rounds.filter((round) => !round.won).length;
  const parts = [`${sides.join(', ')}.`, t('match.rounds.key')];
  if (deaths.length > 0) {
    if (lost === 1) parts.push(t('match.rounds.diedOne'));
    else if (deaths.length === lost) parts.push(t('match.rounds.diedAll', { count: lost }));
    else parts.push(t('match.rounds.diedSome', { count: deaths.length, lost }));
  }
  return parts.join(' ');
}
