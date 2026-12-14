// Junta os dados reais da Riot (API) com os fictícios do que ainda não existe: status da Análise, Foco,
// Erros, Acertos, Mira e Relatórios. Cada Partida real ocupa o lugar de uma fictícia, na mesma ordem,
// e herda dela a parte que não vem da Riot.
import { t, tDynamic } from '../i18n/index.ts';
import { mockMatches } from '../mocks/analyses.ts';
import { mockHome } from '../mocks/home.ts';
import { mockMatchDetails } from '../mocks/match.ts';
import { mockProfile } from '../mocks/profile.ts';
import type {
  AnalysisStatus,
  HomeOverview,
  MatchDetail,
  MatchListItem,
  Profile,
  RiotMatchDetail,
  RiotMatchSummary,
  RiotOverview,
  RiotRoundDeath,
  RoundDeath,
} from './types.ts';

/** Quantas Partidas o Início e o Perfil mostram. */
const WINDOW = 5;
/** O Relatório fictício das posições que não têm um próprio. */
const FALLBACK_ID = '2026-11-13-corrode';

/** Nome em português do Rank pelo número do tier (o mesmo da HenrikDev e do valorant-api.com). */
export const rankName = (tier: number | null | undefined) => tDynamic(`ranks.${tier}`) ?? t('ranks.0');

/** O status fictício da posição. Com uma Partida só, ela aparece pronta: senão o Início ficaria vazio. */
export function slotStatus(index: number, total: number): AnalysisStatus {
  return total > 1 ? (mockMatches[index]?.status ?? 'ready') : 'ready';
}

export function toListItem({ rankTier, ...match }: RiotMatchSummary, index: number, total: number) {
  return {
    ...match,
    mode: t('match.competitive'),
    rankName: rankName(rankTier),
    status: slotStatus(index, total),
  } satisfies MatchListItem;
}

export const mergeMatches = (found: RiotMatchSummary[]) => found.map((match, i) => toListItem(match, i, found.length));

/** As Partidas com a Análise (fictícia) pronta, que é o que o Início e o Perfil mostram. */
const analysed = (found: RiotMatchSummary[]) =>
  mergeMatches(found)
    .filter((match) => match.status === 'ready')
    .slice(0, WINDOW);

function account(riotAccount: HomeOverview['riotAccount']): HomeOverview['riotAccount'] {
  const rank = riotAccount?.rank;
  return riotAccount && { ...riotAccount, rank: rank ? { ...rank, name: rankName(rank.tier) } : null };
}

export function mergeHome({ riotAccount }: RiotOverview, found: RiotMatchSummary[]): HomeOverview {
  const running = mergeMatches(found).find((match) => match.status === 'running');
  const step = mockHome.runningAnalysis!.step;
  return {
    riotAccount: account(riotAccount),
    runningAnalysis: running ? { map: running.map, agent: running.agent, step } : null,
    focus: found.length ? mockHome.focus : null,
    topMistake: found.length ? mockHome.topMistake : null,
    recentMatches: analysed(found),
  };
}

export function mergeProfile({ riotAccount }: RiotOverview, found: RiotMatchSummary[]): Profile {
  return { ...mockProfile, riotAccount: account(riotAccount), matches: analysed(found) };
}

/** A frase da morte, no formato das fictícias: "Jett de Vandal em Meio Flor, aliado a 30 m". */
export function toRoundDeath(death: RiotRoundDeath): RoundDeath {
  const { killerAgent: agent, weapon, location, traded, nearestAllyDistance: ally } = death;
  const by = agent ? (weapon ? t('match.death.byWeapon', { agent, weapon }) : agent) : t('match.death.unknown');
  const where = location ? t('match.death.where', { location }) : '';
  const help = traded
    ? t('match.death.traded')
    : ally === null
      ? t('match.death.noAlly')
      : t('match.death.ally', { distance: ally });
  return { round: death.round, timestamp: death.time.padStart(5, '0'), description: `${by}${where}, ${help}` };
}

/** `index` é a posição da Partida na lista (-1 se ela ficou fora dela). */
export function mergeMatchDetail(detail: RiotMatchDetail, index: number, total: number): MatchDetail {
  const slot = mockMatches[index];
  const mock = (slot && mockMatchDetails[slot.id]) || mockMatchDetails[FALLBACK_ID]!;
  const { adr, firstHalfSide, rounds, roundDeaths, ...summary } = detail;
  return {
    ...toListItem(summary, index < 0 ? mockMatches.length : index, total),
    adr,
    firstHalfSide,
    rounds,
    roundDeaths: roundDeaths.map(toRoundDeath),
    videoUrl: mock.videoUrl,
    reports: mock.reports,
    aim: mock.aim,
  };
}
