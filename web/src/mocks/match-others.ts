// Dados fictícios das Partidas de 05/11 a 11/11 (Lotus, Bind, Haven e Ascent), só para a página Partida ter o que mostrar.
// Nada aqui vem de dados reais: os Rounds batem com o placar da lista, os Princípios existem na Base de
// Conhecimento e os nomes de lugares são callouts de cada mapa, mas os Achados, a Mira e as mortes são inventados.
// Só o Relatório do Claude existe nelas, então a página mostra uma aba só.
import type { Finding, MatchDetail, RoundResult } from '@/lib/types';

const roundsOf = (total: number, lost: number[]): RoundResult[] =>
  Array.from({ length: total }, (_, i) => ({ number: i + 1, won: !lost.includes(i + 1) }));

/** Os ids dos Achados só precisam ser únicos dentro de uma Partida. */
const findings = (prefix: string, list: Omit<Finding, 'id'>[]): Finding[] =>
  list.map((finding, i) => ({ id: `${prefix}${i + 1}`, ...finding }));

type Extra = Pick<MatchDetail, 'adr' | 'firstHalfSide' | 'reports' | 'aim' | 'rounds' | 'roundDeaths'>;

const ascent: Extra = {
  adr: 118,
  firstHalfSide: 'attack',
  reports: [
    {
      author: 'claude',
      focus: {
        title: 'Usar a Flecha Rastreadora antes de expor o corpo, e entrar logo atrás dela com o time.',
        detail: 'Sem aliado pronto para entrar junto, guarde a flecha para a execução em vez de gastá-la no começo do round.',
        drill: 'Nas próximas 3 competitivas, nenhuma morte com a Flecha Rastreadora ainda disponível.',
      },
      mistakes: findings('m', [
        {
          timestamp: '04:20',
          principles: ['UTIL-02', 'UTIL-03'],
          sources: ['riot', 'gemini'],
          title: 'Morrer com a flecha na mão',
          what: 'R3: espiou A Principal com o corpo e morreu com a Flecha Rastreadora e o Drone disponíveis.',
          advice: 'Informação antes do duelo: lance a flecha, espere o resultado e só então mostre o corpo.',
        },
        {
          timestamp: '13:40',
          principles: ['POS-02', 'DEC-01'],
          sources: ['riot'],
          title: 'Duelo seco em Meio Mercado',
          what: 'R9: foi sozinho para Meio Mercado, com o aliado mais próximo a 28 m. Morreu sem troca.',
          advice: 'Combine a rotação no chat e jogue a menos de 15 m de um aliado.',
        },
        {
          timestamp: '21:40',
          principles: ['UTIL-04', 'DEC-03'],
          sources: ['riot', 'gemini'],
          title: 'Confiar na recon vazia',
          what: 'R14: entrou em B Principal depois de uma flecha que não revelou ninguém e morreu para um canto fora do alcance.',
          advice: 'A recon vazia não limpa a área: cheque os cantos fora do alcance antes de entrar relaxado.',
        },
      ]),
      strengths: findings('s', [
        {
          timestamp: '10:05',
          principles: ['UTIL-01', 'DEC-09'],
          sources: ['riot', 'gemini'],
          title: 'Recon na hora da entrada',
          what: 'R7: a flecha revelou dois inimigos em A Jardim e o time entrou colado, com abate e plant.',
          advice: 'Combine a recon com quem vai entrar. A informação rende quando alguém age sobre ela.',
        },
        {
          timestamp: '26:30',
          principles: ['MIRA-02', 'MIRA-01'],
          sources: ['riot', 'gemini'],
          title: 'Mira pronta na quina',
          what: 'R17: segurou B Ponto com a mira na altura da cabeça e matou o primeiro que apareceu com dois tiros.',
          advice: 'Deixe a mira onde o inimigo vai aparecer, na altura da cabeça.',
        },
      ]),
    },
  ],
  aim: {
    summary: 'A mira estava na cabeça em 2 de 5 duelos conferidos no vídeo, e você atirou andando em 2. O HS% de 17% (Riot) é parecido.',
    duels: [
      { timestamp: '03:12', movement: 'moving', height: 'chest' },
      { timestamp: '07:35', movement: 'still', height: 'head' },
      { timestamp: '13:40', movement: 'moving', height: 'chest' },
      { timestamp: '21:44', movement: 'still', height: 'chest' },
      { timestamp: '29:10', movement: 'still', height: 'head' },
    ],
  },
  rounds: roundsOf(22, [2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 18, 20, 22]),
  roundDeaths: [
    { round: 2, timestamp: '02:50', description: 'Peek aberto em A Principal, sem utilitário' },
    { round: 3, timestamp: '04:20', description: 'Espiou A Principal com a flecha e o Drone na mão' },
    { round: 5, timestamp: '07:35', description: 'Rotação para B Ponto sem checar o ângulo, aliado a 25 m' },
    { round: 8, timestamp: '12:10', description: 'Segurou A Árvore sozinho contra três' },
    { round: 9, timestamp: '13:40', description: 'Duelo seco em Meio Mercado, aliado a 28 m' },
    { round: 12, timestamp: '18:25', description: 'Retake em A Ponto sem esperar o time' },
    { round: 14, timestamp: '21:40', description: 'Entrou em B Principal confiando na recon vazia' },
    { round: 20, timestamp: '31:20', description: 'Peek repetido em Meio Link, no mesmo ângulo' },
  ],
};

const haven: Extra = {
  adr: 118,
  firstHalfSide: 'defense',
  reports: [
    {
      author: 'claude',
      focus: {
        title: 'Posicionar a câmera e as armadilhas para segurar o ângulo com o time por perto, e não para jogar de longe.',
        detail: 'Escolha a posição pela cobertura dos aliados, e troque de lugar depois de revelar a sua.',
        drill: 'Nas próximas 3 competitivas, no máximo 3 mortes isoladas por Partida.',
      },
      mistakes: findings('m', [
        {
          timestamp: '05:10',
          principles: ['POS-03', 'POS-05'],
          sources: ['riot', 'gemini'],
          title: 'Repetir a posição depois de ser visto',
          what: 'R4: segurou C Longo no mesmo lugar do R3, depois de ser visto e de matar um. Morreu para o Duelista que já esperava ali.',
          advice: 'Depois de pegar um abate ou ser visto, troque de posição no round seguinte.',
        },
        {
          timestamp: '20:10',
          principles: ['POS-02', 'DEC-04'],
          sources: ['riot'],
          title: 'Rotação longa e sem troca',
          what: 'R14: rotacionou de C Garagem para A Link sozinho e morreu em Meio Pátio, com o aliado mais próximo a 24 m.',
          advice: 'Rotacione junto com um aliado ou espere a informação confirmar o site antes de sair.',
        },
      ]),
      strengths: findings('s', [
        {
          timestamp: '09:50',
          principles: ['POS-05', 'UTIL-01'],
          sources: ['riot', 'gemini'],
          title: 'Armadilha que atrasou a execução',
          what: 'R7: a armadilha em A Acesso entregou o ataque e o time ganhou 4 s para fechar o ângulo.',
          advice: 'Coloque a armadilha onde o time já tem cobertura, e avise no chat quando ela disparar.',
        },
        {
          timestamp: '28:15',
          principles: ['MIRA-01', 'MOV-01'],
          sources: ['riot', 'gemini'],
          title: 'Duelo limpo no clutch',
          what: 'R19: 1v2 em C Ponto, com a mira na cabeça e parado ao atirar nos dois.',
          advice: 'Pare antes de atirar, mesmo sob pressão. É o que dá o primeiro tiro certo.',
        },
      ]),
    },
  ],
  aim: {
    summary: 'A mira estava na cabeça em 3 de 5 duelos conferidos no vídeo, e você atirou andando em 1. Bate com o HS% de 21% (Riot).',
    duels: [
      { timestamp: '04:05', movement: 'still', height: 'head' },
      { timestamp: '09:52', movement: 'still', height: 'head' },
      { timestamp: '15:30', movement: 'moving', height: 'chest' },
      { timestamp: '20:12', movement: 'still', height: 'chest' },
      { timestamp: '28:15', movement: 'still', height: 'head' },
    ],
  },
  rounds: roundsOf(23, [3, 4, 7, 9, 10, 14, 17, 19, 22, 23]),
  roundDeaths: [
    { round: 3, timestamp: '03:40', description: 'Câmera revelada e destruída, morreu no repeek em C Longo' },
    { round: 4, timestamp: '05:10', description: 'Mesma posição do round anterior em C Longo' },
    { round: 9, timestamp: '12:55', description: 'Eco inimigo em Meio Portas, aliado a 20 m' },
    { round: 14, timestamp: '20:10', description: 'Rotação sozinho para Meio Pátio, aliado a 24 m' },
    { round: 17, timestamp: '24:50', description: 'Retake em A Ponto sem esperar o time' },
    { round: 22, timestamp: '33:05', description: 'Peek aberto em A Longo, sem armadilha' },
  ],
};

const bind: Extra = {
  adr: 131,
  firstHalfSide: 'attack',
  reports: [
    {
      author: 'claude',
      focus: {
        title: 'Lançar as smokes no tempo da entrada do time, e entrar junto com elas.',
        detail: 'Smoke cedo some antes da entrada; tarde, deixa o time exposto. Combine o tempo no chat.',
        drill: 'No deathmatch, treine 10 entradas seguidas saindo no momento em que a smoke fecha o ângulo.',
      },
      mistakes: findings('m', [
        {
          timestamp: '04:10',
          principles: ['UTIL-01', 'COM-01'],
          sources: ['riot', 'gemini'],
          title: 'Smoke fora do tempo',
          what: 'R3: as smokes em B Longo caíram 6 s antes da entrada do time e sumiram quando eles chegaram.',
          advice: 'Lance a smoke quando o time já estiver saindo, e avise a contagem no chat.',
        },
        {
          timestamp: '24:35',
          principles: ['DEC-03', 'ECO-01'],
          sources: ['riot'],
          title: 'Compra desalinhada',
          what: 'R16: comprou rifle e escudo pesado quando o time chamou força. O time ficou com armas fracas e você sem créditos no round seguinte.',
          advice: 'Siga a chamada do time: a compra desalinhada enfraquece os dois rounds.',
        },
        {
          timestamp: '36:50',
          principles: ['DEC-06', 'POS-03'],
          sources: ['riot', 'gemini'],
          title: 'Perseguir o abate',
          what: 'R24: matou um inimigo em B Salão e foi atrás do segundo sem trocar de posição. Morreu e o round decisivo foi perdido.',
          advice: 'Depois do abate, troque de posição e deixe o time vir buscar a vantagem.',
        },
      ]),
      strengths: findings('s', [
        {
          timestamp: '13:30',
          principles: ['UTIL-01', 'DEC-09'],
          sources: ['riot', 'gemini'],
          title: 'Smoke e Paranoia juntas',
          what: 'R9: a Paranoia cegou A Curto no instante em que a smoke fechou A Link, e o time entrou sem tomar dano.',
          advice: 'Junte os utilitários na mesma janela de tempo: o efeito somado dá espaço ao time.',
        },
        {
          timestamp: '19:20',
          principles: ['MIRA-01', 'MIRA-02'],
          sources: ['riot', 'gemini'],
          title: 'Pré-mira no canto certo',
          what: 'R13: abriu B Esquina com a mira já na cabeça e matou com um burst curto.',
          advice: 'Mira na altura certa antes do contato, e só depois o corpo.',
        },
      ]),
    },
  ],
  aim: {
    summary: 'A mira estava na cabeça em 2 de 6 duelos conferidos no vídeo, e você atirou andando em 3. O HS% de 15% (Riot) mostra o mesmo.',
    duels: [
      { timestamp: '02:40', movement: 'moving', height: 'chest' },
      { timestamp: '08:50', movement: 'moving', height: 'off_target' },
      { timestamp: '19:20', movement: 'still', height: 'head' },
      { timestamp: '24:38', movement: 'still', height: 'chest' },
      { timestamp: '32:15', movement: 'moving', height: 'chest' },
      { timestamp: '36:48', movement: 'still', height: 'head' },
    ],
  },
  rounds: roundsOf(24, [2, 3, 6, 7, 9, 12, 14, 16, 18, 19, 21, 22, 24]),
  roundDeaths: [
    { round: 2, timestamp: '02:40', description: 'Entrada em B Longo sem a smoke, correndo' },
    { round: 3, timestamp: '04:10', description: 'Entrou em B Longo depois de a smoke sumir' },
    { round: 6, timestamp: '08:50', description: 'Atirou andando em B Salão' },
    { round: 12, timestamp: '18:40', description: 'Retake em A Ponto sem esperar o time' },
    { round: 16, timestamp: '24:35', description: 'Sem escudo na compra, morreu no primeiro duelo' },
    { round: 21, timestamp: '32:15', description: 'Peek largo em A Saída, sem flash do time' },
    { round: 24, timestamp: '36:50', description: 'Perseguiu o segundo inimigo em B Salão' },
  ],
};

const lotus: Extra = {
  adr: 129,
  firstHalfSide: 'defense',
  reports: [
    {
      author: 'claude',
      focus: {
        title: 'Em defesa, guardar a Paranoia e a smoke para o retake, em vez de gastar no começo do round.',
        detail: 'Utilitário que recarrega vai no início; o de uso único espera o time decidir onde o ataque vai.',
        drill: 'Nas próximas 3 competitivas, nenhuma morte com a Paranoia ainda disponível.',
      },
      mistakes: findings('m', [
        {
          timestamp: '05:00',
          principles: ['UTIL-05', 'UTIL-02'],
          sources: ['riot', 'gemini'],
          title: 'Utilitário gasto cedo demais',
          what: 'R4: gastou a Paranoia e uma smoke em C Principal nos primeiros 10 s e chegou ao retake sem nada.',
          advice: 'Espere o time decidir o site antes de usar o utilitário de uso único.',
        },
        {
          timestamp: '24:15',
          principles: ['POS-01', 'DEC-07'],
          sources: ['riot'],
          title: 'Mesmo ângulo em todos os rounds',
          what: 'R16: segurou A Ponto de novo no mesmo ângulo dos últimos 3 rounds. O ataque já esperava e matou com uma flash.',
          advice: 'Varie a posição a cada round para o ataque não ler o seu padrão.',
        },
      ]),
      strengths: findings('s', [
        {
          timestamp: '08:40',
          principles: ['POS-02', 'UTIL-01'],
          sources: ['riot', 'gemini'],
          title: 'Smoke que protegeu a troca',
          what: 'R7: fechou A Link com a smoke no momento em que o aliado trocou o abate, e o time segurou o site.',
          advice: 'Jogue o utilitário para quem está no duelo. É assim que a troca acontece.',
        },
        {
          timestamp: '16:05',
          principles: ['MIRA-01', 'MOV-01'],
          sources: ['riot', 'gemini'],
          title: 'Rifle parado, no peek certo',
          what: 'R11: parou antes de atirar em B Principal e acertou dois headshots seguidos.',
          advice: 'Pare antes de atirar. É a base do primeiro tiro certo.',
        },
      ]),
    },
  ],
  aim: {
    summary: 'A mira estava na cabeça em 3 de 5 duelos conferidos no vídeo, e você atirou andando em 1. Bate com o HS% de 18% (Riot).',
    duels: [
      { timestamp: '03:20', movement: 'still', height: 'head' },
      { timestamp: '11:10', movement: 'still', height: 'head' },
      { timestamp: '16:05', movement: 'still', height: 'head' },
      { timestamp: '24:16', movement: 'moving', height: 'chest' },
      { timestamp: '27:30', movement: 'still', height: 'chest' },
    ],
  },
  rounds: roundsOf(21, [4, 5, 8, 10, 13, 16, 18, 20]),
  roundDeaths: [
    { round: 4, timestamp: '05:00', description: 'Retake em C Ponto sem Paranoia nem smoke' },
    { round: 5, timestamp: '06:30', description: 'Segurou C Principal sozinho depois de ser visto' },
    { round: 10, timestamp: '14:10', description: 'Rotação para B Ponto, aliado a 22 m' },
    { round: 16, timestamp: '24:15', description: 'Mesmo ângulo em A Ponto pelo quarto round' },
    { round: 18, timestamp: '27:30', description: 'Peek aberto em A Descida contra duas flashes' },
  ],
};

/** O que a página Partida mostra a mais, por id de Partida da lista de Análises. */
export const mockOtherMatches: Record<string, Extra> = {
  '2026-11-11-ascent': ascent,
  '2026-11-09-haven': haven,
  '2026-11-07-bind': bind,
  '2026-11-05-lotus': lotus,
};
