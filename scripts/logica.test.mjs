import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumirPartida, timeAtacante } from './lib/resumo.mjs';
import { dividirEmJanelas, normalizarJanela, mesclarJanelas, calibrarSincronia, eventosApiNoVideo } from './lib/log-video.mjs';
import { lerTimestamp, formatarTimestamp } from './lib/config.mjs';
import { consolidarRodadas } from './lib/mira.mjs';
import { unanime, sinaisEntreRounds, nomesHabilidades, secaoDoAgente, validarRelatorio, trecho, roundsMd } from './lib/analise.mjs';
import { registrarPartida, recorrencia, medias, secoesDoPerfil, aplicarSecoes, catalogoParaPrompt } from './lib/historico.mjs';

const p = (puuid, team) => ({ puuid, name: puuid, tag: 'BR1', team });
const jogador = (puuid, team_id, agente) => ({ puuid, name: puuid, tag: 'BR1', team_id, agent: { name: agente }, stats: { score: 500, kills: 2, deaths: 1, assists: 0, headshots: 5, bodyshots: 15, legshots: 0, damage: { dealt: 300 } } });

const partida = {
  metadata: { match_id: 'm1', map: { name: 'Ascent' }, queue: { id: 'competitive', name: 'Competitive' }, started_at: '2026-11-27T21:00:00Z', game_length_in_ms: 2400000 },
  players: [jogador('eu', 'Blue', 'Omen'), jogador('ali', 'Blue', 'Sova'), jogador('ini', 'Red', 'Jett'), jogador('ini2', 'Red', 'Raze')],
  teams: [{ team_id: 'Blue', won: true, rounds: { won: 1, lost: 1 } }, { team_id: 'Red', won: false, rounds: { won: 1, lost: 1 } }],
  rounds: [
    { id: 0, winning_team: 'Red', result: 'Elimination', stats: [] },
    { id: 1, winning_team: 'Blue', result: 'Elimination', stats: [], plant: { round_time_in_ms: 60000, site: 'A', player: p('ini', 'Red') } },
  ],
  kills: [
    // Round 1: Jett me mata isolado; Sova troca em 2s.
    { round: 0, time_in_round_in_ms: 30000, time_in_match_in_ms: 60000, killer: p('ini', 'Red'), victim: p('eu', 'Blue'), weapon: { name: 'Vandal' }, location: { x: 0, y: 0 }, player_locations: [{ player: p('ini', 'Red'), location: { x: 1000, y: 0 } }, { player: p('ali', 'Blue'), location: { x: 3000, y: 0 } }] },
    { round: 0, time_in_round_in_ms: 32000, time_in_match_in_ms: 62000, killer: p('ali', 'Blue'), victim: p('ini', 'Red'), weapon: { name: 'Phantom' }, location: { x: 1000, y: 0 }, player_locations: [] },
    // Round 2: Raze mata o Sova; eu troco em 3s.
    { round: 1, time_in_round_in_ms: 20000, time_in_match_in_ms: 200000, killer: p('ini2', 'Red'), victim: p('ali', 'Blue'), weapon: { name: 'Vandal' }, location: { x: 0, y: 0 }, player_locations: [] },
    { round: 1, time_in_round_in_ms: 23000, time_in_match_in_ms: 203000, killer: p('eu', 'Blue'), victim: p('ini2', 'Red'), weapon: { name: 'Ghost' }, location: { x: 500, y: 0 }, player_locations: [{ player: p('eu', 'Blue'), location: { x: 0, y: 500 } }] },
  ],
};

test('resumo detecta morte isolada, trocada, first death e troca feita', () => {
  const r = resumirPartida(partida, partida.players[0], []);
  assert.equal(r.eu.first_deaths, 1);
  assert.equal(r.eu.mortes_trocadas, 1);
  assert.equal(r.eu.mortes_isoladas, 1); // Sova a 30 m
  assert.equal(r.eu.trocas_feitas, 1);
  assert.equal(r.eu.hs_pct, 25);
  assert.equal(r.rounds[0].minha_morte.aliado_mais_proximo_m, 30);
  assert.equal(r.rounds[0].minha_morte.distancia_m, 10);
  assert.equal(r.rounds[0].placar_antes, '0-0');
  assert.equal(r.rounds[1].placar_antes, '0-1');
  assert.equal(r.rounds[0].lado, 'defesa'); // Red ataca primeiro
  assert.equal(r.rounds[1].compra.nos, 'eco');
  assert.equal(r.rounds[0].kills[0].vitima, 'VOCÊ');
  assert.equal(r.rounds[0].kills[0].matador, 'Jett (inimigo)');
});

test('lados alternam na prorrogação', () => {
  assert.equal(timeAtacante(0, 12), 'Red');
  assert.equal(timeAtacante(12, 12), 'Blue');
  assert.equal(timeAtacante(24, 12), 'Red');
  assert.equal(timeAtacante(25, 12), 'Blue');
});

test('timestamps', () => {
  assert.equal(lerTimestamp('01:15'), 75);
  assert.equal(lerTimestamp('1:02:03'), 3723);
  assert.equal(lerTimestamp(''), null);
  assert.equal(formatarTimestamp(3723), '1:02:03');
  assert.equal(formatarTimestamp(75), '01:15');
});

test('janelas com sobreposição e sem sobra minúscula', () => {
  assert.deepEqual(dividirEmJanelas(2400, 900, 30), [{ inicio: 0, fim: 900 }, { inicio: 870, fim: 1770 }, { inicio: 1740, fim: 2400 }]);
  assert.deepEqual(dividirEmJanelas(950, 900, 30), [{ inicio: 0, fim: 950 }]);
});

const janelaBruta = (ts) => ({ rounds: [{ numero: 5, placar_no_hud: '2-2', inicio_compra: ts[0], inicio_acao: ts[1], minha_morte: ts[2], eventos: [{ t: ts[2], tipo: 'morte', descricao: 'x' }], observacoes: [] }], notas_gerais: '' });

test('normaliza timestamps relativos ao trecho', () => {
  const rel = normalizarJanela(janelaBruta(['00:10', '00:40', '01:10']), { inicio: 870, fim: 1770 });
  assert.equal(rel.deslocamento_aplicado_s, 870);
  assert.equal(rel.rounds[0].minha_morte_s, 940);
  const abs = normalizarJanela(janelaBruta(['15:00', '15:30', '16:00']), { inicio: 870, fim: 1770 });
  assert.equal(abs.deslocamento_aplicado_s, 0);
  assert.equal(abs.rounds[0].minha_morte_s, 960);
});

test('mescla round repetido nas duas janelas sem duplicar eventos', () => {
  const a = normalizarJanela(janelaBruta(['14:20', '14:50', '']), { inicio: 0, fim: 900 });
  const b = normalizarJanela(janelaBruta(['14:20', '14:50', '15:20']), { inicio: 870, fim: 1770 });
  const [r] = mesclarJanelas([a, b]);
  assert.equal(r.minha_morte_s, 920);
  assert.equal(r.eventos.length, 1);
});

test('calibra a sincronia pela base certa e posiciona eventos da API', () => {
  // Riot conta a partir da queda da barreira: morte em 30s de round, barreira em 100s do vídeo => morte em 130s.
  const video = [
    { numero: 1, inicio_compra_s: 70, inicio_acao_s: 100, minha_morte_s: 130 },
    { numero: 2, inicio_compra_s: 200, inicio_acao_s: 230, minha_morte_s: 270 },
  ];
  const api = [
    { numero: 1, minha_morte: { t_ms: 30000, por: 'Jett', onde: 'A' }, meus_abates: [] },
    { numero: 2, minha_morte: { t_ms: 40000, por: 'Raze', onde: 'B' }, meus_abates: [{ t_ms: 20000, vitima: 'Raze', arma: 'Ghost', de_onde: 'B' }] },
  ];
  const s = calibrarSincronia(video, api);
  assert.equal(s.base, 'acao');
  assert.equal(s.calibrado, true);
  const ev = eventosApiNoVideo(video, api, s);
  assert.equal(ev.find((e) => e.tipo === 'abate').t_video, '04:10');
});

test('votação da mira: unânime fica, divergente vira incerto, parado fica de fora', () => {
  const base = { duelo: 2, round: 2, tipo: 'morte', t_video: '02:24', duelo_visivel: true, pre_mira: 'perto', correcao_vertical: 'pequena', abertura: 'parado_segurando', disparo: 'burst', agachou: false, quem_atirou_primeiro: 'jogador', parado_ao_atirar: 'sim', descricao: 'd' };
  const c = consolidarRodadas([
    { ...base, altura_mira_antes: 'cabeca', confianca: 'alta', modelo: 'a' },
    { ...base, altura_mira_antes: 'peito', confianca: 'media', modelo: 'b' },
    { ...base, altura_mira_antes: 'peito', confianca: 'alta', modelo: 'b', descricao: '' },
  ]);
  assert.equal(c.altura_mira_antes, 'incerto');
  assert.deepEqual(c.votos.altura_mira_antes, ['cabeca', 'peito', 'peito']);
  assert.deepEqual(c.campos_incertos, ['altura_mira_antes']);
  assert.equal(c.disparo, 'burst');
  assert.equal(c.agachou, false);
  assert.equal(c.confianca, 'media');
  assert.equal(c.rodadas, 3);
  assert.equal('parado_ao_atirar' in c, false);
  assert.deepEqual(c.descricao, ['d', 'd']);
});

// ---------- análise por modelo grátis (lib/analise.mjs) ----------

const roundA = (numero, extra) => ({
  numero, lado: 'defesa', resultado: 'vitória', como: 'Elimination', placar_antes: '0-0',
  compra: { nos: 'compra completa', eles: 'compra completa', media_nos: 4000, media_eles: 4000 },
  minha_economia: { arma: 'Vandal' }, plant: null, minha_morte: null, meus_abates: [], kills: [], ...extra,
});
const morte = (t_ms, extra) => ({ t: `0:${String(t_ms / 1000).padStart(2, '0')}`, t_ms, por: 'Jett (inimigo)', de_onde: 'A Link', isolada: false, aliado_mais_proximo_m: 10, primeira_morte_do_round: false, ...extra });
const dadosA = {
  eu: { kda: '3/4/7', habilidades_usadas: { grenade: 0, ability1: 3, ability2: 10, ultimate: 0 } },
  aliados: [{ kda: '10/5/2' }, { kda: '5/5/9' }],
  rounds: [
    roundA(1, { resultado: 'derrota', minha_morte: morte(30000, { isolada: true }) }),
    roundA(2, { resultado: 'derrota', compra: { nos: 'compra completa', eles: 'eco', media_nos: 4500, media_eles: 900 }, minha_morte: morte(25000), kills: [{ t: '0:20', t_ms: 20000, matador: 'Fade (inimigo)', vitima: 'Sova (aliado)' }] }),
    roundA(3, { resultado: 'derrota', plant: { t_ms: 40000, site: 'B', por: 'Clove (inimigo)' }, minha_morte: morte(50000, { aliado_mais_proximo_m: null }) }),
    roundA(4, { meus_abates: [{ t_ms: 10000, vitima: 'Raze (inimigo)', de_onde: 'Meio' }], minha_morte: morte(13000) }),
    roundA(5),
    roundA(6),
  ],
};
const logA = { eventos_api_no_video: [{ round: 1, tipo: 'morte', t_video: '01:10' }], rounds: [{ numero: 1, eventos: [{ t: '00:50' }], observacoes: [] }] };

test('unanime só aceita votos iguais', () => {
  assert.equal(unanime(['cabeca', 'cabeca', 'cabeca']), 'cabeca');
  assert.equal(unanime(['cabeca', 'peito', 'cabeca']), 'incerto');
  assert.equal(unanime(undefined), 'incerto');
});

test('sinais entre rounds: derrotas com morte, vantagem de compra, retake, re-peek, sequências e habilidades', () => {
  const s = sinaisEntreRounds(dadosA, logA, { C: 'Passos Tenebrosos', X: 'Salto das Sombras' }).join('\n');
  assert.match(s, /Rounds perdidos pelo time: 3\. Em 3 deles eu morri \(R1 \[01:10\] isolada, R2, R3\)/);
  assert.match(s, /R2 PERDIDO COM VANTAGEM DE COMPRA/);
  assert.match(s, /Sequência de 3 derrotas \(R1–R3\): eu morri em 3/);
  assert.match(s, /Sequência de 3 vitórias \(R4–R6\): eu morri em 1/);
  assert.match(s, /R3 morri NO RETAKE: 10 s depois do plant no B; aliados vivos \(contando eu\): 5\. Aliado mais próximo: nenhum aliado vivo/);
  assert.match(s, /R4: morri 3 s depois do meu abate/);
  assert.match(s, /Habilidades nunca usadas na partida: C \(Passos Tenebrosos\), X \(Salto das Sombras\)/);
  assert.match(s, /Assistências: 7 minhas; a maior entre os aliados foi 9/);
});

test('secaoDoAgente e nomesHabilidades leem agentes.md', () => {
  const md = '### Omen\nTexto.\n- **C — Passos Tenebrosos**: ...\n- **X — Salto das Sombras**: ...\n\n### Viper\n- **C — Veneno**: ...';
  const sec = secaoDoAgente(md, 'Omen');
  assert.ok(!sec.includes('Viper'));
  assert.deepEqual(nomesHabilidades(sec), { C: 'Passos Tenebrosos', X: 'Salto das Sombras' });
  assert.equal(secaoDoAgente(md, 'Sova'), '');
});

test('validarRelatorio acusa id e timestamp que não existem', () => {
  const v = validarRelatorio('Erro em [01:11] (POS-02) e em [09:59] (POS-99).', { principiosMd: '- **POS-02 — x**', timestamps: ['01:10', '00:50'] });
  assert.deepEqual(v.ids_inventados, ['POS-99']);
  assert.deepEqual(v.timestamps_sem_base, ['09:59']);
});

test('trecho corta entre títulos', () => {
  assert.equal(trecho('# A\nx\n## B\ny\n## C\nz', '## B', '## C'), '## B\ny');
  assert.equal(trecho('# A\n## B\ny', '## B'), '## B\ny');
});

// ---------- histórico e perfil (lib/historico.mjs) ----------
const dadosPartida = (id, inicio, kda, extra = {}) => ({
  partida: { id, inicio, mapa: 'Ascent', resultado: 'vitória', placar: '13-9' },
  eu: { agente: 'Omen', kda, acs: 200, adr: 130, hs_pct: 20, first_deaths: 2, mortes: Number(kda.split('/')[1]), mortes_trocadas: 2, mortes_isoladas: 4, ...extra },
});
const ids = new Set(['POS-02', 'MIRA-01', 'UTIL-01']);

test('histórico: ids novos, reaproveitados, ids de Princípio inválidos e partida repetida', () => {
  let h = registrarPartida(null, { dados: dadosPartida('m1', '2026-11-10T22:00:00Z', '10/10/5'), pasta: 'partidas/a', idsValidos: ids,
    achados: { analise: 'claude', foco: 'Jogar perto do time', erros: [{ id: 'novo', nome: 'Morrer isolado', detalhe: '6 isoladas', principios: ['POS-02', 'XYZ-99'] }, { id: 'novo', nome: 'Mira no peito', detalhe: 'HS 18%', principios: ['MIRA-01'] }], fortes: [{ id: 'novo', nome: 'Smokes', detalhe: '40 smokes', principios: ['UTIL-01'] }] } });
  assert.deepEqual(Object.keys(h.catalogo.erros), ['E1', 'E2']);
  assert.deepEqual(h.catalogo.erros.E1.principios, ['POS-02']);

  const segunda = { analise: 'gemini', foco: 'Mira na cabeça', erros: [{ id: 'E1', nome: 'outro nome', detalhe: '3 isoladas', principios: ['POS-02'] }, { id: 'E9', nome: 'Faca na mão', detalhe: 'R6', principios: [] }], fortes: [] };
  h = registrarPartida(h, { dados: dadosPartida('m2', '2026-11-12T22:00:00Z', '20/8/3'), pasta: 'partidas/b', idsValidos: ids, achados: segunda });
  assert.equal(h.catalogo.erros.E1.nome, 'Morrer isolado'); // id reaproveitado mantém o nome
  assert.equal(h.catalogo.erros.E3.nome, 'Faca na mão'); // id inexistente vira novo
  h = registrarPartida(h, { dados: dadosPartida('m2', '2026-11-12T22:00:00Z', '20/8/3'), pasta: 'partidas/b', idsValidos: ids, achados: segunda });
  assert.equal(h.partidas.length, 2); // reanalisar substitui
  assert.deepEqual(Object.keys(h.catalogo.erros), ['E1', 'E2', 'E3']); // sem órfãos nem ids andando

  const erros = Object.fromEntries(recorrencia(h, 'erros').map((e) => [e.id, e]));
  assert.equal(erros.E1.tendencia, 'repetiu (2 seguidas)');
  assert.equal(erros.E1.ultimoDetalhe, '3 isoladas');
  assert.equal(erros.E2.tendencia, 'melhorou: não apareceu nas últimas 1');
  assert.equal(erros.E3.tendencia, 'novo');
  assert.equal(recorrencia(h, 'fortes')[0].tendencia, 'não apareceu nas últimas 1');
  assert.deepEqual(medias(h), { partidas: 2, kda: '15/9/4', acs: 200, adr: 130, hs_pct: 20, first_deaths: 2, trocadas: '4/18', isoladas: 4 });
  assert.match(catalogoParaPrompt(h), /E1: Morrer isolado \(POS-02\) · em 2 de 2 partidas/);
});

test('perfil: troca só as seções geradas e preserva as outras', () => {
  const h = registrarPartida(null, { dados: dadosPartida('m1', '2026-11-10T22:00:00Z', '10/10/5'), pasta: 'partidas/a', idsValidos: ids,
    achados: { analise: 'gemini', foco: 'Jogar perto do time', erros: [{ id: 'novo', nome: 'Morrer isolado', detalhe: '6 isoladas', principios: ['POS-02'] }], fortes: [] } });
  const antes = '# Perfil\n\n## Quem é\n- Rank: Ouro\n\n## Foco atual\nvelho\n\n## Notas do coach\nminha nota\n\n## Médias (últimas 3)\nvelha\n';
  const md = aplicarSecoes(antes, secoesDoPerfil(h));
  assert.match(md, /## Quem é\n- Rank: Ouro/);
  assert.match(md, /## Notas do coach\nminha nota/);
  assert.match(md, /## Foco atual\n\*\*Jogar perto do time\*\* \(definido em/);
  assert.ok(!md.includes('velho') && !md.includes('velha'));
  assert.match(md, /\| \*\*Morrer isolado\*\*: 6 isoladas \| POS-02 \| 1 de 1 \|/);
  assert.match(md, /## Histórico\n\| Data/);
  assert.equal(aplicarSecoes(md, secoesDoPerfil(h)), md); // idempotente
  assert.match(aplicarSecoes('', secoesDoPerfil(h)), /^# Perfil do Jogador\n\n## Quem é/);
});

test('rounds.md: uma linha por round com timestamps e sinais', () => {
  const dados = { ...dadosA, partida: { mapa: 'Ascent', inicio: '2026-11-10T22:00:00Z', placar: '3-3' }, eu: { ...dadosA.eu, agente: 'Omen' } };
  const md = roundsMd(dados, { ...logA, eventos_api_no_video: [{ round: 1, tipo: 'morte', t_video: '01:10', descricao: 'Você morreu para Jett (inimigo) (Vandal) em A Link' }], rounds: [{ numero: 1, observacoes: [{ gravidade: 3, avaliacao: 'erro', descricao: 'Peek seco' }] }] });
  const linhas = md.split('\n').filter((l) => /^\| \d/.test(l));
  assert.equal(linhas.length, 6);
  assert.match(linhas[0], /Morreu para Jett \(inimigo\) \(Vandal\) em A Link \[01:10\]/);
  assert.match(linhas[0], /\*\*isolada\*\*.*não trocada.*\(vídeo\) Peek seco/);
  assert.match(linhas[1], /perdido com vantagem de compra/);
  assert.match(linhas[2], /morte no retake, 10 s depois do plant/);
  assert.match(linhas[3], /morreu logo depois do próprio abate/);
});
