// Partida sintética no formato da HenrikDev v4, com dois Rounds: nada de dados de outros jogadores no git.
const player = (puuid: string, team_id: string, agent: string) => ({
  puuid,
  name: puuid,
  tag: 'BR1',
  team_id,
  tier: { id: 15, name: 'Platinum 1' },
  agent: { name: agent },
  stats: { score: 500, kills: 2, deaths: 1, assists: 0, headshots: 5, bodyshots: 15, legshots: 0, damage: { dealt: 300 } },
});

const ref = (puuid: string, team: string) => ({ puuid, name: puuid, tag: 'BR1', team });

/** Round 1: Jett me mata (trocado em 2 s, aliado a 30 m), derrota. Round 2: vitória com um abate meu. */
export function syntheticMatch(id: string, startedAt: string) {
  return {
    metadata: {
      match_id: id,
      started_at: startedAt,
      is_completed: true,
      game_length_in_ms: 2_400_000,
      map: { id: 'mapa-sem-callouts', name: 'Ascent' },
      queue: { id: 'competitive', name: 'Competitive' },
    },
    players: [player('eu', 'Blue', 'Omen'), player('ali', 'Blue', 'Sova'), player('ini', 'Red', 'Jett'), player('ini2', 'Red', 'Raze')],
    teams: [
      { team_id: 'Blue', won: true, rounds: { won: 1, lost: 1 } },
      { team_id: 'Red', won: false, rounds: { won: 1, lost: 1 } },
    ],
    rounds: [
      { id: 0, winning_team: 'Red', result: 'Elimination', stats: [] },
      { id: 1, winning_team: 'Blue', result: 'Elimination', stats: [] },
    ],
    kills: [
      {
        round: 0,
        time_in_round_in_ms: 30_000,
        time_in_match_in_ms: 60_000,
        killer: ref('ini', 'Red'),
        victim: ref('eu', 'Blue'),
        weapon: { name: 'Vandal' },
        location: { x: 0, y: 0 },
        player_locations: [
          { player: ref('ini', 'Red'), location: { x: 1000, y: 0 } },
          { player: ref('ali', 'Blue'), location: { x: 3000, y: 0 } },
        ],
      },
      {
        round: 0,
        time_in_round_in_ms: 32_000,
        time_in_match_in_ms: 62_000,
        killer: ref('ali', 'Blue'),
        victim: ref('ini', 'Red'),
        weapon: { name: 'Phantom' },
        location: { x: 1000, y: 0 },
        player_locations: [],
      },
      {
        round: 1,
        time_in_round_in_ms: 23_000,
        time_in_match_in_ms: 203_000,
        killer: ref('eu', 'Blue'),
        victim: ref('ini2', 'Red'),
        weapon: { name: 'Ghost' },
        location: { x: 500, y: 0 },
        player_locations: [],
      },
    ],
  };
}
