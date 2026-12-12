// Dados fictícios da página Partida, até a API ter a rota. Só a Partida de 13/11 (Corrode) vem de dados reais
// (relatorio.md, mira-duelos.json e dados.json); o Relatório do Gemini dela é adaptado dos achados-gemini.json.
// As outras Partidas prontas vêm de match-others.ts (inventadas). As que ainda rodam ou foram interrompidas só têm o resumo da lista.
import type { Finding, MatchDetail, RoundResult } from '@/lib/types';
import { mockMatches } from './analyses.ts';
import { mockOtherMatches } from './match-others.ts';

const CORRODE_ID = '2026-11-13-corrode';

const claudeMistakes: Finding[] = [
  {
    id: 'm1',
    timestamp: '04:16',
    principles: ['POS-02', 'DEC-01'],
    sources: ['riot'],
    title: 'Morrer longe do time, sem troca',
    what: '6 das 11 mortes foram isoladas e só 1 foi trocada. No R3, o aliado mais próximo estava a 30 m.',
    advice: 'Sem aliado a 15 m no minimapa, espere ou jogue de onde ele te cubra.',
  },
  {
    id: 'm2',
    timestamp: '05:57',
    principles: ['DEC-10', 'UTIL-01'],
    sources: ['riot', 'gemini'],
    title: 'Retake sozinho, sem utilitário',
    what: 'R4: entrou no A 7 s depois do plant e morreu para o Chamber a 10 m. O Breach caiu junto.',
    advice: 'Espere os aliados, lance a smoke na spike e a Paranoia, e só então entre.',
  },
  {
    id: 'm3',
    timestamp: '24:42',
    principles: ['DEC-03', 'DEC-09'],
    sources: ['riot', 'gemini'],
    title: 'Peek aberto contra eco',
    what: 'R16: compra completa contra bônus. A Fade matou 3 em 2 s em A Pátio, você entre eles.',
    advice: 'Entre depois da smoke do time, de um ângulo por vez, e não em fila no corredor.',
  },
];

const claudeStrengths: Finding[] = [
  {
    id: 's1',
    timestamp: '15:13',
    principles: ['MIRA-01', 'MOV-04'],
    sources: ['riot', 'gemini'],
    title: 'Duelo modelo no primeiro abate',
    what: 'R10: abriu Meio Janela de lado, com a mira já na cabeça. Headshot no Chamber a 31 m.',
    advice: 'Mira na altura certa antes do contato, parar e soltar um burst curto.',
  },
  {
    id: 's2',
    timestamp: '01:38',
    principles: ['MIRA-02', 'MIRA-01'],
    sources: ['riot', 'gemini'],
    title: 'Pré-mira na borda da smoke',
    what: 'R1: mira encostada na quina, na linha da cabeça. Dois tiros de Ghost, sem ajustar.',
    advice: 'Deixe a mira onde o inimigo vai aparecer, na altura da cabeça.',
  },
  {
    id: 's3',
    timestamp: '12:36',
    principles: ['UTIL-01', 'POS-02'],
    sources: ['riot', 'gemini'],
    title: 'Smoke que fechou o round',
    what: 'R8: a smoke em A Guindaste preparou o abate no Chamber que encerrou o round.',
    advice: 'Use a smoke para abrir o duelo com o time perto.',
  },
];

// Rounds perdidos: 3 a 7, 16 e 19. Placar final 13-7.
const LOST = new Set([3, 4, 5, 6, 7, 16, 19]);
const corrodeRounds: RoundResult[] = Array.from({ length: 20 }, (_, i) => ({ number: i + 1, won: !LOST.has(i + 1) }));

const corrode = (base: MatchDetail): MatchDetail => ({
  ...base,
  adr: 71,
  firstHalfSide: 'defense',
  reports: [
    {
      author: 'claude',
      focus: {
        title: 'Antes de abrir qualquer ângulo ou rotacionar, ter um aliado a 15 m ou menos.',
        detail: 'Se não houver, espere o aliado chegar ou recue para uma posição coberta.',
        drill: 'Nas próximas 3 competitivas, no máximo 3 mortes isoladas por Partida e pelo menos 3 mortes trocadas.',
      },
      mistakes: claudeMistakes,
      strengths: claudeStrengths,
    },
    {
      author: 'gemini',
      focus: {
        title:
          'Antes de entrar em qualquer bomb ou contestar uma rotação, checar o minimapa para garantir que você está a menos de 15 metros de um aliado para jogar em dupla.',
        detail: 'Sem aliado perto, espere ou recue.',
        drill: 'Nas próximas 3 competitivas, no máximo 3 mortes isoladas por Partida e pelo menos 3 mortes trocadas.',
      },
      mistakes: claudeMistakes.slice(0, 2),
      strengths: claudeStrengths.slice(2),
    },
  ],
  aim: {
    summary:
      'A mira estava na cabeça em só 1 de 6 duelos conferidos no vídeo, e você atirou andando em 2. Bate com o HS% de 19% (Riot).',
    duels: [
      { timestamp: '02:24', movement: 'moving', height: 'chest' },
      { timestamp: '08:23', movement: 'still', height: 'chest' },
      { timestamp: '15:13', movement: 'still', height: 'head' },
      { timestamp: '24:42', movement: 'still', height: 'chest' },
      { timestamp: '26:34', movement: 'moving', height: 'off_target' },
      { timestamp: '27:24', movement: 'still', height: 'chest' },
    ],
  },
  rounds: corrodeRounds,
  roundDeaths: [
    { round: 3, timestamp: '04:16', description: 'Sheriff contra a Jett em Meio Flor, aliado a 30 m' },
    { round: 4, timestamp: '05:57', description: 'Retake em A Guindaste sem apoio de utilitário' },
    { round: 5, timestamp: '06:58', description: 'Rotação sem checar o ângulo, aliado a 29 m' },
    { round: 6, timestamp: '09:44', description: 'Retake sozinho, 5 s antes de a spike explodir' },
    { round: 7, timestamp: '11:05', description: 'Entrou no B Ponto de Sheriff, aliado a 17 m' },
    { round: 16, timestamp: '24:42', description: 'Fade matou 3 em 2 s em A Pátio' },
    { round: 19, timestamp: '27:24', description: 'Duelo seco em B Acesso, aliado a 26 m' },
  ],
});

export const mockMatchDetails: Record<string, MatchDetail> = Object.fromEntries(
  mockMatches.map((item): [string, MatchDetail] => {
    const base: MatchDetail = {
      ...item,
      adr: Math.round(item.acs * 0.7),
      videoUrl: null,
      firstHalfSide: 'defense',
      reports: [],
      aim: null,
      rounds: [],
      roundDeaths: [],
    };
    if (item.id === CORRODE_ID) return [item.id, corrode(base)];
    return [item.id, { ...base, ...mockOtherMatches[item.id] }];
  }),
);
