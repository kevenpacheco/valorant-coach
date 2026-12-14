import { readFileSync } from 'node:fs';
import path from 'node:path';
import { calloutsNoIndice } from '../../../../scripts/lib/geometria.mjs';
import { resumirPartida } from '../../../../scripts/lib/resumo.mjs';
import { ROOT } from '../env.ts';
import type { RiotMatch } from '../services/henrik.ts';

/** O que o painel lê do resultado de `resumirPartida` (nomes em português, como no dados.json). */
export interface MatchSummaryData {
  partida: { id: string; mapa: string; modo: string; inicio: string; placar: string; lado_inicial: 'ataque' | 'defesa' };
  eu: {
    agente: string;
    kda: string;
    acs: number;
    adr: number;
    hs_pct: number | null;
    mortes_trocadas: number;
    mortes_isoladas: number;
  };
  rounds: {
    numero: number;
    resultado: 'vitória' | 'derrota';
    minha_morte: {
      t: string;
      por_agente: string | null;
      arma: string | null;
      onde: string | null;
      distancia_m: number | null;
      foi_trocada: boolean;
      aliado_mais_proximo_m: number | null;
    } | null;
  }[];
  /** Tier do Rank do jogador nesta Partida (mesmo número do valorant-api.com). */
  rank_tier: number | null;
}

let calloutIndex: Parameters<typeof calloutsNoIndice>[0] | undefined;

function calloutsFor(map: RiotMatch['metadata']['map']) {
  try {
    calloutIndex ??= JSON.parse(readFileSync(path.join(/*turbopackIgnore: true*/ ROOT, 'conhecimento', 'jogo', 'callouts.json'), 'utf8'));
  } catch {
    // Sem `npm run jogo`, a Partida entra sem o nome das regiões.
    return [];
  }
  return calloutsNoIndice(calloutIndex!, map);
}

/** O resumo da Partida do ponto de vista do jogador, ou `null` se ele não está nela. */
export function summarizeMatch(match: RiotMatch, puuid: string): MatchSummaryData | null {
  const me = match.players.find((player) => player.puuid === puuid);
  if (!me) return null;
  const summary = resumirPartida(match, me, calloutsFor(match.metadata.map)) as unknown as Omit<MatchSummaryData, 'rank_tier'>;
  return { ...summary, rank_tier: me.tier?.id ?? null };
}
