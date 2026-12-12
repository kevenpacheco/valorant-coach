// Dados fictícios do Início, até a API ter a rota. Só a Partida de 13/11 (Corrode) é real.
import type { HomeOverview, MatchSummary } from '@/lib/types';

export const match = (data: Omit<MatchSummary, 'id' | 'mode' | 'rankName'>): MatchSummary => ({
  id: `${data.startedAt.slice(0, 10)}-${data.map.toLowerCase()}`,
  mode: 'Competitivo',
  rankName: 'Platina 1',
  ...data,
});

const riotAccount: HomeOverview['riotAccount'] = {
  name: 'Nome',
  tag: 'TAG',
  rank: { tier: 15, name: 'Platina 1', rr: 47 },
};

export const mockHome: HomeOverview = {
  riotAccount,
  runningAnalysis: { map: 'Split', agent: 'Omen', step: 'video_log' },
  focus: {
    title: 'Antes de abrir qualquer ângulo ou rotacionar, ter um aliado a 15 m ou menos.',
    detail: 'Se não houver, espere o aliado chegar ou recue para uma posição coberta.',
    drill: 'Nas próximas 3 competitivas, no máximo 3 mortes isoladas por Partida e pelo menos 3 mortes trocadas.',
  },
  topMistake: {
    title: 'Morrer longe do time, sem troca',
    principles: ['POS-02', 'DEC-01', 'POS-03'],
    appearances: 4,
    outOf: 5,
    lastDetail: '6 mortes isoladas e 1 trocada.',
    fix: 'Sem aliado a 15 m no minimapa, espere ou jogue de onde ele te cubra.',
  },
  recentMatches: [
    match({ startedAt: '2026-11-13T21:53:00-03:00', map: 'Corrode', agent: 'Omen', roundsWon: 13, roundsLost: 7, kills: 6, deaths: 11, assists: 13, acs: 101, hsPercent: 19, isolatedDeaths: 6 }),
    match({ startedAt: '2026-11-11T21:10:00-03:00', map: 'Ascent', agent: 'Sova', roundsWon: 9, roundsLost: 13, kills: 14, deaths: 17, assists: 6, acs: 176, hsPercent: 17, isolatedDeaths: 7 }),
    match({ startedAt: '2026-11-09T20:40:00-03:00', map: 'Haven', agent: 'Cypher', roundsWon: 13, roundsLost: 10, kills: 12, deaths: 14, assists: 9, acs: 168, hsPercent: 21, isolatedDeaths: 4 }),
    match({ startedAt: '2026-11-07T22:05:00-03:00', map: 'Bind', agent: 'Omen', roundsWon: 11, roundsLost: 13, kills: 15, deaths: 18, assists: 5, acs: 190, hsPercent: 15, isolatedDeaths: 5 }),
    match({ startedAt: '2026-11-05T21:30:00-03:00', map: 'Lotus', agent: 'Omen', roundsWon: 13, roundsLost: 8, kills: 13, deaths: 12, assists: 8, acs: 185, hsPercent: 18, isolatedDeaths: 3 }),
  ],
};

/** Usuário sem nenhuma Partida analisada (abra o Início com ?mock=empty). */
export const mockEmptyHome: HomeOverview = {
  riotAccount,
  runningAnalysis: null,
  focus: null,
  topMistake: null,
  recentMatches: [],
};
