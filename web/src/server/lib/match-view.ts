// Converte o resumo guardado no banco para o que a API devolve (tipos Riot* de lib/types.ts).
import type { RiotMatchDetail, RiotMatchSummary } from '@/lib/types.ts';
import type { MatchSummaryData } from './match-summary.ts';

export function toMatchSummary(id: string, data: MatchSummaryData): RiotMatchSummary {
  const [roundsWon = 0, roundsLost = 0] = data.partida.placar.split('-').map(Number);
  const [kills = 0, deaths = 0, assists = 0] = data.eu.kda.split('/').map(Number);
  return {
    id,
    startedAt: data.partida.inicio,
    map: data.partida.mapa,
    agent: data.eu.agente,
    mode: 'competitive',
    rankTier: data.rank_tier,
    roundsWon,
    roundsLost,
    kills,
    deaths,
    assists,
    acs: data.eu.acs,
    hsPercent: data.eu.hs_pct ?? 0,
    isolatedDeaths: data.eu.mortes_isoladas,
    tradedDeaths: data.eu.mortes_trocadas,
  };
}

export function toMatchDetail(id: string, data: MatchSummaryData): RiotMatchDetail {
  return {
    ...toMatchSummary(id, data),
    adr: data.eu.adr,
    firstHalfSide: data.partida.lado_inicial === 'ataque' ? 'attack' : 'defense',
    rounds: data.rounds.map((round) => ({ number: round.numero, won: round.resultado === 'vitória' })),
    roundDeaths: data.rounds.flatMap(({ numero, resultado, minha_morte: death }) =>
      death && resultado === 'derrota'
        ? [
            {
              round: numero,
              time: death.t,
              killerAgent: death.por_agente,
              weapon: death.arma,
              location: death.onde,
              distance: death.distancia_m,
              traded: death.foi_trocada,
              nearestAllyDistance: death.aliado_mais_proximo_m,
            },
          ]
        : [],
    ),
  };
}
