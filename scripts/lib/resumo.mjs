import { calloutMaisProximo, distanciaM } from './geometria.mjs';

/** Janela para considerar que uma morte foi trocada. */
export const TROCA_MS = 5000;
/** Aliado vivo mais próximo acima disto = morte isolada. */
export const ISOLADO_M = 15;

export const mmss = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Time atacante no round (índice 0-based). O Red começa atacando; na prorrogação os lados alternam a cada round. */
export function timeAtacante(indice, metade) {
  if (indice < metade) return 'Red';
  if (indice < metade * 2) return 'Blue';
  return (indice - metade * 2) % 2 === 0 ? 'Red' : 'Blue';
}

export function tipoCompra(mediaLoadout, indice, metade) {
  if (indice === 0 || indice === metade) return 'pistol';
  if (mediaLoadout < 1500) return 'eco';
  if (mediaLoadout < 3700) return 'força/bônus';
  return 'compra completa';
}

/** Nome da pasta da partida: AAAA-MM-DD-HHMM-mapa (horário local). */
export function nomePasta(partida) {
  const d = new Date(partida.metadata.started_at);
  const p2 = (n) => String(n).padStart(2, '0');
  const mapa = String(partida.metadata.map?.name ?? 'mapa').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}-${mapa}`;
}

const media = (nums) => (nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0);

/**
 * Resume uma partida (formato HenrikDev v4) do ponto de vista de `eu`.
 * `callouts` = lista do mapa (scripts/lib/callouts.mjs) para traduzir x,y em nome de região.
 */
export function resumirPartida(partida, eu, callouts = []) {
  const meuTime = eu.team_id;
  const jogadores = new Map(partida.players.map((p) => [p.puuid, p]));
  const timeDe = (j) => jogadores.get(j?.puuid)?.team_id ?? j?.team;
  const ehAliado = (j) => timeDe(j) === meuTime;
  const rotulo = (j) => {
    if (!j) return '?';
    if (j.puuid === eu.puuid) return 'VOCÊ';
    const agente = jogadores.get(j.puuid)?.agent?.name ?? j.name;
    return `${agente} (${ehAliado(j) ? 'aliado' : 'inimigo'})`;
  };
  const local = (pos) => calloutMaisProximo(callouts, pos);
  const posicaoDe = (kill, puuid) => kill.player_locations?.find((pl) => pl.player?.puuid === puuid)?.location ?? null;

  const metade = /swiftplay/i.test(partida.metadata.queue?.id ?? '') ? 4 : 12;
  const killsPorRound = new Map();
  for (const k of [...(partida.kills ?? [])].sort((a, b) => a.time_in_match_in_ms - b.time_in_match_in_ms)) {
    if (!killsPorRound.has(k.round)) killsPorRound.set(k.round, []);
    killsPorRound.get(k.round).push(k);
  }

  const agregado = { first_bloods: 0, first_deaths: 0, mortes: 0, mortes_trocadas: 0, mortes_isoladas: 0, trocas_feitas: 0, plants: 0, defuses: 0, multikills: 0 };
  let placarNos = 0;
  let placarEles = 0;

  const rounds = (partida.rounds ?? []).map((r, i) => {
    const id = r.id ?? i;
    const ks = killsPorRound.get(id) ?? [];
    let atacante = timeAtacante(i, metade);
    if (r.plant?.player) atacante = timeDe(r.plant.player) ?? atacante; // o plant confirma quem ataca
    const venceu = r.winning_team === meuTime;

    const eco = r.stats ?? [];
    const loadouts = (time) => eco.filter((s) => timeDe(s.player) === time).map((s) => s.economy?.loadout_value ?? 0);
    const outroTime = partida.teams.find((t) => t.team_id !== meuTime)?.team_id;
    const minhaEco = eco.find((s) => s.player?.puuid === eu.puuid)?.economy;
    const mediaNos = media(loadouts(meuTime));
    const mediaEles = media(loadouts(outroTime));

    const kills = ks.map((k) => {
      const posMatador = posicaoDe(k, k.killer?.puuid);
      return {
        t: mmss(k.time_in_round_in_ms),
        t_ms: k.time_in_round_in_ms,
        matador: rotulo(k.killer),
        vitima: rotulo(k.victim),
        arma: k.weapon?.name ?? null,
        local_matador: local(posMatador),
        local_vitima: local(k.location),
        distancia_m: distanciaM(posMatador, k.location),
      };
    });

    let minhaMorte = null;
    const meusAbates = [];
    ks.forEach((k, idx) => {
      if (k.victim?.puuid === eu.puuid) {
        const trocada = ks.some((k2) => k2.victim?.puuid === k.killer?.puuid && k2.time_in_round_in_ms >= k.time_in_round_in_ms && k2.time_in_round_in_ms - k.time_in_round_in_ms <= TROCA_MS);
        const aliadosVivos = (k.player_locations ?? []).filter((pl) => pl.player?.puuid !== eu.puuid && ehAliado(pl.player));
        const dists = aliadosVivos.map((pl) => distanciaM(pl.location, k.location)).filter((d) => d !== null);
        const maisProximo = dists.length ? Math.min(...dists) : null;
        minhaMorte = {
          t: mmss(k.time_in_round_in_ms),
          t_ms: k.time_in_round_in_ms,
          por: rotulo(k.killer),
          por_agente: jogadores.get(k.killer?.puuid)?.agent?.name ?? null,
          arma: k.weapon?.name ?? null,
          onde: local(k.location),
          de_onde: local(posicaoDe(k, k.killer?.puuid)),
          distancia_m: distanciaM(posicaoDe(k, k.killer?.puuid), k.location),
          primeira_morte_do_round: idx === 0,
          foi_trocada: trocada,
          aliado_mais_proximo_m: maisProximo,
          isolada: maisProximo === null || maisProximo > ISOLADO_M,
        };
        agregado.mortes++;
        if (idx === 0) agregado.first_deaths++;
        if (trocada) agregado.mortes_trocadas++;
        if (minhaMorte.isolada) agregado.mortes_isoladas++;
      }
      if (k.killer?.puuid === eu.puuid) {
        const troca = ks.some((k0) => k0.killer?.puuid === k.victim?.puuid && ehAliado(k0.victim) && k0.time_in_round_in_ms <= k.time_in_round_in_ms && k.time_in_round_in_ms - k0.time_in_round_in_ms <= TROCA_MS);
        meusAbates.push({
          t: mmss(k.time_in_round_in_ms),
          t_ms: k.time_in_round_in_ms,
          vitima: rotulo(k.victim),
          arma: k.weapon?.name ?? null,
          de_onde: local(posicaoDe(k, eu.puuid)),
          distancia_m: distanciaM(posicaoDe(k, eu.puuid), k.location),
          primeiro_abate_do_round: idx === 0,
          trocou_aliado: troca,
        });
        if (idx === 0) agregado.first_bloods++;
        if (troca) agregado.trocas_feitas++;
      }
    });
    if (meusAbates.length >= 3) agregado.multikills++;
    if (r.plant?.player?.puuid === eu.puuid) agregado.plants++;
    if (r.defuse?.player?.puuid === eu.puuid) agregado.defuses++;

    const resumo = {
      numero: i + 1,
      placar_antes: `${placarNos}-${placarEles}`,
      lado: atacante === meuTime ? 'ataque' : 'defesa',
      resultado: venceu ? 'vitória' : 'derrota',
      como: r.result ?? null,
      compra: { nos: tipoCompra(mediaNos, i, metade), eles: tipoCompra(mediaEles, i, metade), media_nos: mediaNos, media_eles: mediaEles },
      minha_economia: minhaEco
        ? { loadout: minhaEco.loadout_value, sobra: minhaEco.remaining, arma: minhaEco.weapon?.name ?? null, colete: minhaEco.armor?.name ?? null }
        : null,
      plant: r.plant ? { t: mmss(r.plant.round_time_in_ms), t_ms: r.plant.round_time_in_ms, site: r.plant.site, por: rotulo(r.plant.player) } : null,
      defuse: r.defuse ? { t: mmss(r.defuse.round_time_in_ms), t_ms: r.defuse.round_time_in_ms, por: rotulo(r.defuse.player) } : null,
      minha_morte: minhaMorte,
      meus_abates: meusAbates,
      kills,
    };
    if (venceu) placarNos++;
    else placarEles++;
    return resumo;
  });

  const s = eu.stats ?? {};
  const tiros = (s.headshots ?? 0) + (s.bodyshots ?? 0) + (s.legshots ?? 0);
  const nRounds = rounds.length || 1;
  const meuTimeInfo = partida.teams.find((t) => t.team_id === meuTime);
  const resumoJogador = (p) => ({ nome: `${p.name}#${p.tag}`, agente: p.agent?.name, kda: `${p.stats?.kills}/${p.stats?.deaths}/${p.stats?.assists}`, acs: Math.round((p.stats?.score ?? 0) / nRounds), rank: p.tier?.name ?? null });

  return {
    partida: {
      id: partida.metadata.match_id,
      mapa: partida.metadata.map?.name,
      modo: partida.metadata.queue?.name ?? partida.metadata.queue?.id,
      inicio: partida.metadata.started_at,
      duracao_min: Math.round((partida.metadata.game_length_in_ms ?? 0) / 60000),
      placar: `${meuTimeInfo?.rounds?.won ?? placarNos}-${meuTimeInfo?.rounds?.lost ?? placarEles}`,
      resultado: placarNos === placarEles ? 'empate' : meuTimeInfo?.won ? 'vitória' : 'derrota',
      lado_inicial: timeAtacante(0, metade) === meuTime ? 'ataque' : 'defesa',
    },
    eu: {
      nome: `${eu.name}#${eu.tag}`,
      agente: eu.agent?.name,
      rank: eu.tier?.name ?? null,
      kda: `${s.kills}/${s.deaths}/${s.assists}`,
      acs: Math.round((s.score ?? 0) / nRounds),
      adr: Math.round((s.damage?.dealt ?? 0) / nRounds),
      hs_pct: tiros ? Math.round((100 * (s.headshots ?? 0)) / tiros) : null,
      acertos: { cabeca: s.headshots ?? 0, corpo: s.bodyshots ?? 0, perna: s.legshots ?? 0 },
      dano: { causado: s.damage?.dealt ?? null, recebido: s.damage?.received ?? null },
      ...agregado,
      habilidades_usadas: eu.ability_casts ?? null,
    },
    aliados: partida.players.filter((p) => p.team_id === meuTime && p.puuid !== eu.puuid).map(resumoJogador),
    inimigos: partida.players.filter((p) => p.team_id !== meuTime).map(resumoJogador),
    rounds,
  };
}
