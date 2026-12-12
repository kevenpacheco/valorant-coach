// Dados fictícios da página Análises, até a API ter a rota. Só a Partida de 13/11 (Corrode) é real.
import type { MatchListItem } from '@/lib/types';
import { match, mockHome } from './home.ts';

export const mockMatches: MatchListItem[] = [
  { ...match({ startedAt: '2026-11-15T21:20:00-03:00', map: 'Split', agent: 'Omen', roundsWon: 13, roundsLost: 11, kills: 16, deaths: 13, assists: 7, acs: 198, hsPercent: 20, isolatedDeaths: 3 }), status: 'running' },
  ...mockHome.recentMatches.map((recent): MatchListItem => ({ ...recent, status: 'ready' })),
  { ...match({ startedAt: '2026-11-03T20:15:00-03:00', map: 'Sunset', agent: 'Sova', roundsWon: 8, roundsLost: 13, kills: 9, deaths: 16, assists: 4, acs: 132, hsPercent: 14, isolatedDeaths: 6 }), status: 'interrupted' },
];
