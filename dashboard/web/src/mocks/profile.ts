// Dados fictícios do Perfil, até a API ter a rota. Só a Partida de 13/11 (Corrode) é real.
import type { Profile, ProfileFinding } from '@/lib/types';
import { mockHome } from './home.ts';

/** Mortes trocadas de cada Partida de `mockHome.recentMatches`, na mesma ordem (da mais nova para a mais antiga). */
const TRADED_DEATHS = [1, 3, 3, 5, 4];

const LAST_SEEN = '2026-11-13T21:53:00-03:00';

const finding = (data: Omit<ProfileFinding, 'lastSeen'>): ProfileFinding => ({ lastSeen: LAST_SEEN, ...data });

export const mockProfile: Profile = {
  riotAccount: mockHome.riotAccount,
  focus: mockHome.focus,
  matches: mockHome.recentMatches.map((recent, index) => ({ ...recent, tradedDeaths: TRADED_DEATHS[index]! })),
  findings: [
    finding({
      id: 'E4',
      kind: 'mistake',
      title: 'Mira fora da cabeça',
      detail: 'Em 6 duelos conferidos, mira na cabeça em só 1',
      principles: ['MIRA-01', 'MIRA-02'],
      appearances: 3,
      trend: 'same',
    }),
    finding({
      id: 'F2',
      kind: 'strength',
      title: 'Mira sem tiros na perna',
      detail: 'Zero tiros na perna',
      principles: ['MIRA-01'],
      appearances: 4,
      trend: 'same',
    }),
    finding({
      id: 'E5',
      kind: 'mistake',
      title: 'Atirar andando',
      detail: '2 de 6 duelos conferidos, os dois viraram morte',
      principles: ['MOV-01'],
      appearances: 2,
      trend: 'improving',
    }),
    finding({
      id: 'E1',
      kind: 'mistake',
      title: 'Morrer longe do time, sem troca',
      detail: '6 mortes isoladas, 1 trocada, 0 trocas feitas',
      principles: ['POS-02', 'DEC-01', 'POS-03'],
      appearances: 4,
      trend: 'worsening',
    }),
    finding({
      id: 'F3',
      kind: 'strength',
      title: 'Rende com rifle e perto do time',
      detail: '5 Rounds vencidos seguidos, com 1 morte',
      principles: ['POS-02'],
      appearances: 2,
      trend: 'same',
    }),
    finding({
      id: 'E2',
      kind: 'mistake',
      title: 'Retake sozinho ou cedo demais, sem utilitário',
      detail: 'R4, R6 e R7: entrou no site depois do plant sem apoio',
      principles: ['DEC-10', 'DEC-02', 'UTIL-01'],
      appearances: 2,
      trend: 'improving',
    }),
    finding({
      id: 'E3',
      kind: 'mistake',
      title: 'Peek aberto no ataque, sem utilitário',
      detail: 'R16: 3 mortes em 2 s no A Pátio',
      principles: ['DEC-09', 'DEC-03', 'POS-04'],
      appearances: 1,
      trend: 'first',
    }),
    finding({
      id: 'F1',
      kind: 'strength',
      title: 'Smokes do Omen em todo Round',
      detail: '38 usos de E em 20 Rounds, 13 assistências',
      principles: ['UTIL-01'],
      appearances: 3,
      trend: 'improving',
    }),
  ],
  focusHistory: [
    {
      startedAt: '2026-11-13T21:53:00-03:00',
      map: 'Corrode',
      title: 'Ter um aliado a 15 m ou menos antes de abrir um ângulo ou rotacionar.',
      matches: 1,
    },
    {
      startedAt: '2026-11-07T22:05:00-03:00',
      map: 'Bind',
      title: 'Colocar a mira na altura da cabeça antes de abrir o ângulo.',
      matches: 3,
    },
    { startedAt: '2026-11-05T21:30:00-03:00', map: 'Lotus', title: 'Parar antes de atirar.', matches: 1 },
  ],
};

/** Usuário sem nenhuma Partida analisada (abra o Perfil com ?mock=empty). */
export const mockEmptyProfile: Profile = {
  riotAccount: mockHome.riotAccount,
  focus: null,
  matches: [],
  findings: [],
  focusHistory: [],
};
