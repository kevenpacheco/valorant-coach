// Lógica pura da análise feita por um modelo grátis (scripts/analisar.mjs):
// o código cruza as fontes e calcula os sinais entre rounds; o modelo só interpreta e escreve.
import { lerTimestamp } from './config.mjs';

/** Valor das 3 rodadas da mira se todas concordam; senão "incerto". */
export function unanime(votos) {
  if (!Array.isArray(votos) || votos.length === 0) return 'incerto';
  return votos.every((v) => v === votos[0]) ? String(votos[0]) : 'incerto';
}

/** Trecho de um Markdown entre dois títulos (fim exclusivo; sem fim vai até o final). */
export function trecho(md, inicio, fim) {
  const i = md.indexOf(inicio);
  if (i < 0) return '';
  const j = fim ? md.indexOf(fim, i + inicio.length) : -1;
  return md.slice(i, j < 0 ? undefined : j).trim();
}

/** Seção "### <Agente>" de conhecimento/jogo/agentes.md. */
export function secaoDoAgente(agentesMd, agente) {
  const i = agentesMd.indexOf(`### ${agente}\n`);
  if (i < 0) return '';
  const j = agentesMd.indexOf('\n### ', i + 4);
  return agentesMd.slice(i, j < 0 ? undefined : j).trim();
}

/** Nomes das habilidades a partir da seção do agente ("- **C — Nome**"). */
export function nomesHabilidades(secao) {
  const nomes = {};
  for (const m of secao.matchAll(/\*\*([CQEX]) — ([^*]+)\*\*/g)) nomes[m[1]] = m[2].trim();
  return nomes;
}

// Riot: grenade = C, ability1 = Q, ability2 = E, ultimate = X.
const TECLAS = [['grenade', 'C'], ['ability1', 'Q'], ['ability2', 'E'], ['ultimate', 'X']];

const nivelCompra = (c = '') => (c.includes('compra completa') ? 2 : c === 'pistol' || c.includes('força') ? 1 : 0);
const tVideo = (log, round, tipo) => log.eventos_api_no_video?.find((e) => e.round === round && e.tipo === tipo)?.t_video;
const ehNosso = (vitima) => vitima.includes('aliado') || vitima === 'VOCÊ';

/** Sinais que só aparecem olhando vários rounds juntos. São fato (vêm da Riot). */
export function sinaisEntreRounds(dados, log, nomes = {}) {
  const R = dados.rounds;
  const out = [];
  const marca = (r) => (tVideo(log, r.numero, 'morte') ? ` [${tVideo(log, r.numero, 'morte')}]` : '');

  const perdidos = R.filter((r) => r.resultado === 'derrota');
  const perdidosComMorte = perdidos.filter((r) => r.minha_morte);
  if (perdidos.length) {
    out.push(`Rounds perdidos pelo time: ${perdidos.length}. Em ${perdidosComMorte.length} deles eu morri (${perdidosComMorte.map((r) => `R${r.numero}${marca(r)}${r.minha_morte.isolada ? ' isolada' : ''}`).join(', ') || 'nenhum'}).`);
  }
  const ganhos = R.filter((r) => r.resultado === 'vitória');
  out.push(`Rounds ganhos: ${ganhos.length}. Eu sobrevivi em ${ganhos.filter((r) => !r.minha_morte).length} deles.`);

  for (const r of R) {
    const dif = nivelCompra(r.compra?.nos) - nivelCompra(r.compra?.eles);
    if (dif > 0 && r.resultado === 'derrota') {
      const nossas = r.kills.filter((k) => ehNosso(k.vitima)).map((k) => `${k.t} ${k.vitima} por ${k.matador}`).join('; ');
      out.push(`R${r.numero} PERDIDO COM VANTAGEM DE COMPRA (nós ${r.compra.nos}, média ${r.compra.media_nos} x eles ${r.compra.eles}, média ${r.compra.media_eles}). Minha morte: ${r.minha_morte ? `${marca(r).trim()} aos ${r.minha_morte.t} do round` : 'sobrevivi'}. Mortes do nosso lado: ${nossas || 'nenhuma'}.`);
    }
    if (dif < 0 && r.resultado === 'vitória') out.push(`R${r.numero} ganho em desvantagem de compra (nós ${r.compra.nos} x eles ${r.compra.eles}).`);
  }

  const seqs = [];
  for (const r of R) {
    const atual = seqs.at(-1);
    if (atual && atual[0].resultado === r.resultado) atual.push(r);
    else seqs.push([r]);
  }
  for (const s of seqs.filter((s) => s.length >= 3)) {
    const mortes = s.filter((r) => r.minha_morte);
    const isoladas = mortes.filter((r) => r.minha_morte.isolada).length;
    const armas = [...new Set(s.map((r) => r.minha_economia?.arma).filter(Boolean))].join('/');
    out.push(`Sequência de ${s.length} ${s[0].resultado === 'vitória' ? 'vitórias' : 'derrotas'} (R${s[0].numero}–R${s.at(-1).numero}): eu morri em ${mortes.length} desses rounds (${isoladas} isoladas). Minhas armas: ${armas || '?'}.`);
  }

  for (const r of R) {
    const m = r.minha_morte;
    if (!(r.lado === 'defesa' && r.plant?.por?.includes('inimigo') && m && m.t_ms > r.plant.t_ms)) continue;
    const vivos = 5 - r.kills.filter((k) => k.vitima.includes('aliado') && k.t_ms < m.t_ms).length;
    const perto = m.aliado_mais_proximo_m == null ? 'nenhum aliado vivo' : `${m.aliado_mais_proximo_m} m`;
    out.push(`R${r.numero} morri NO RETAKE${marca(r)}: ${Math.round((m.t_ms - r.plant.t_ms) / 1000)} s depois do plant no ${r.plant.site}; aliados vivos (contando eu): ${vivos}. Aliado mais próximo: ${perto}.`);
  }

  for (const r of R) {
    if (!r.minha_morte) continue;
    for (const k of r.meus_abates ?? []) {
      const dt = r.minha_morte.t_ms - k.t_ms;
      if (dt > 0 && dt <= 5000) out.push(`R${r.numero}: morri ${Math.round(dt / 1000)} s depois do meu abate (${k.vitima} de ${k.de_onde}); fui morto de ${r.minha_morte.de_onde}. Sinal de ficar no mesmo ângulo depois do abate.`);
    }
  }

  const cedo = R.filter((r) => r.minha_morte && r.minha_morte.t_ms < 20000);
  if (cedo.length) out.push(`Mortes nos primeiros 20 s do round: ${cedo.map((r) => `R${r.numero} (${r.minha_morte.t}${r.minha_morte.primeira_morte_do_round ? ', primeira morte do round' : ''})`).join(', ')}.`);

  const h = dados.eu.habilidades_usadas ?? {};
  const rotulo = (tecla) => (nomes[tecla] ? `${tecla} (${nomes[tecla]})` : tecla);
  const zeradas = TECLAS.filter(([campo]) => h[campo] === 0).map(([, t]) => rotulo(t));
  if (zeradas.length) out.push(`Habilidades nunca usadas na partida: ${zeradas.join(', ')}.`);

  const assist = (kda) => Number(String(kda).split('/')[2]);
  const minhas = assist(dados.eu.kda);
  const maiorAliado = Math.max(...dados.aliados.map((a) => assist(a.kda)));
  out.push(`Assistências: ${minhas} minhas; a maior entre os aliados foi ${maiorAliado}.`);
  return out;
}

/** Material da partida já cruzado por round, pronto para o modelo ler. */
export function cruzarMaterial({ dados, log, mira = [], nomes = {} }) {
  const eu = dados.eu;
  const p = dados.partida;
  const L = [];
  const h = eu.habilidades_usadas ?? {};
  L.push(`# Partida: ${p.mapa} · ${eu.agente} · ${p.resultado} ${p.placar} · início ${p.inicio}`);
  L.push(`Números do jogador (Riot, fato): KDA ${eu.kda} · ACS ${eu.acs} · ADR ${eu.adr} · HS ${eu.hs_pct}% · first bloods ${eu.first_bloods} · first deaths ${eu.first_deaths} · mortes ${eu.mortes} · mortes trocadas ${eu.mortes_trocadas} · mortes isoladas ${eu.mortes_isoladas} · trocas feitas ${eu.trocas_feitas} · plants ${eu.plants} · defuses ${eu.defuses}`);
  L.push(`Habilidades usadas na partida: ${TECLAS.map(([campo, t]) => `${t}${nomes[t] ? ` (${nomes[t]})` : ''} ${h[campo] ?? '?'}`).join(' · ')}`);
  const outros = [...dados.aliados.map((a) => ({ ...a, time: 'aliado' })), ...dados.inimigos.map((a) => ({ ...a, time: 'inimigo' }))];
  L.push(`Outros jogadores: ${outros.map((a) => `${a.agente} (${a.time}) ${a.kda} ACS ${a.acs}`).join(' · ')}`);
  const s = log.sincronia ?? {};
  L.push(`Sincronia vídeo↔Riot calibrada: ${s.calibrado ? 'sim' : 'NÃO (timestamps da Riot no vídeo são aproximados)'}. Os timestamps "[MM:SS]" abaixo estão no relógio do vídeo; os "aos M:SS" estão no relógio do round.`);
  if (log.notas_gerais?.length) L.push(`Notas gerais do Gemini (observação, pode errar): ${log.notas_gerais.join(' | ')}`);
  L.push('', '# Sinais entre rounds (calculados em código a partir da Riot: são fato)');
  for (const linha of sinaisEntreRounds(dados, log, nomes)) L.push(`- ${linha}`);
  L.push('');

  for (const r of dados.rounds) {
    const lr = log.rounds?.find((x) => x.numero === r.numero) ?? {};
    L.push(`## Round ${r.numero} — ${r.lado}, ${r.resultado} (${r.como}), placar antes ${r.placar_antes}`);
    L.push(`- Compra: nós ${r.compra.nos} (média ${r.compra.media_nos}) x eles ${r.compra.eles} (média ${r.compra.media_eles}). Minha arma: ${r.minha_economia?.arma ?? '?'}, colete: ${r.minha_economia?.colete ?? 'nenhum'}, sobra ${r.minha_economia?.sobra ?? '?'}.`);
    if (r.plant) L.push(`- Plant aos ${r.plant.t} no ${r.plant.site} por ${r.plant.por}.`);
    for (const e of log.eventos_api_no_video?.filter((x) => x.round === r.numero) ?? []) L.push(`- [${e.t_video}] (Riot) ${e.descricao}`);
    const m = r.minha_morte;
    if (m) L.push(`- Minha morte (Riot): aos ${m.t}, por ${m.por} (${m.arma ?? '?'}) de ${m.de_onde}, ${m.distancia_m} m. Primeira morte do round: ${m.primeira_morte_do_round ? 'sim' : 'não'}. Trocada: ${m.foi_trocada ? 'sim' : 'NÃO'}. Aliado mais próximo: ${m.aliado_mais_proximo_m ?? 'nenhum vivo'} m. Isolada (>15 m): ${m.isolada ? 'SIM' : 'não'}.`);
    else L.push('- Sobrevivi ao round.');
    for (const k of r.meus_abates ?? []) L.push(`- Meu abate (Riot): aos ${k.t}, ${k.vitima} com ${k.arma} de ${k.de_onde}, ${k.distancia_m} m. Primeiro abate do round: ${k.primeiro_abate_do_round ? 'sim' : 'não'}. Trocou aliado: ${k.trocou_aliado ? 'sim' : 'não'}.`);
    const nossas = r.kills.filter((k) => k.vitima.includes('aliado')).map((k) => `${k.t} ${k.vitima}`);
    if (nossas.length) L.push(`- Aliados mortos (relógio do round): ${nossas.join(', ')}`);
    for (const o of lr.observacoes ?? []) L.push(`- [${o.t}] (Gemini, observação) ${o.categoria} · ${o.avaliacao} · gravidade ${o.gravidade}: ${o.descricao}`);
    for (const d of mira.filter((x) => x.round === r.numero && x.duelo_visivel !== false && x.confianca !== 'baixa')) {
      const v = d.votos ?? {};
      const descricao = Array.isArray(d.descricao) ? d.descricao[0] : d.descricao;
      L.push(`- [${d.t_video}] Duelo (${d.tipo}, ${d.arma}, ${d.distancia_m} m, vs ${d.oponente}). Unânime nas rodadas do Gemini: altura da mira ${unanime(v.altura_mira_antes)}, pré-mira ${unanime(v.pre_mira)}, disparo ${unanime(v.disparo)}, quem atirou primeiro ${unanime(v.quem_atirou_primeiro)}. Descrição de uma rodada (pode errar): ${descricao ?? '-'}`);
    }
    L.push('');
  }
  return L.join('\n');
}

const capitalizar = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);
const cel = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\n+/g, ' ');
const curto = (s = '', n = 160) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** rounds.md montado em código: uma linha por round, com os timestamps do vídeo. */
export function roundsMd(dados, log) {
  const p = dados.partida;
  const L = [
    `# Rounds · ${p.mapa} · ${dados.eu.agente} · ${new Date(p.inicio).toLocaleDateString('pt-BR')} (${p.placar})`,
    '',
    'Timestamps são do vídeo (MM:SS). Compra = sua arma e colete · média de crédito do time contra a do inimigo. Observações marcadas "(vídeo)" vêm do Gemini e podem errar.',
    '',
    '| R | Lado | Compra | Resultado | O que você fez | Observação principal |',
    '|---|---|---|---|---|---|',
  ];
  for (const r of dados.rounds) {
    const ev = (log.eventos_api_no_video ?? []).filter((e) => e.round === r.numero).sort((a, b) => a.t_video.localeCompare(b.t_video));
    const meus = ev.filter((e) => e.tipo !== 'plant' || e.descricao.includes('VOCÊ')).map((e) => `${e.descricao.replace(/^Você /, '')} [${e.t_video}]`);
    const fez = meus.length ? capitalizar(meus.join('; ')) : r.minha_morte ? `Morreu aos ${r.minha_morte.t} do round` : 'Sobreviveu, sem abates';

    const obs = [];
    const m = r.minha_morte;
    if (m?.primeira_morte_do_round) obs.push('**first death**');
    if (m?.isolada) obs.push(m.aliado_mais_proximo_m == null ? '**isolada** (nenhum aliado vivo)' : `**isolada** (aliado a ${m.aliado_mais_proximo_m} m)`);
    if (m && !m.foi_trocada) obs.push('não trocada');
    if (m && r.lado === 'defesa' && r.plant?.por?.includes('inimigo') && m.t_ms > r.plant.t_ms) obs.push(`morte no retake, ${Math.round((m.t_ms - r.plant.t_ms) / 1000)} s depois do plant`);
    if (m && (r.meus_abates ?? []).some((k) => m.t_ms - k.t_ms > 0 && m.t_ms - k.t_ms <= 5000)) obs.push('morreu logo depois do próprio abate');
    if (nivelCompra(r.compra?.nos) > nivelCompra(r.compra?.eles) && r.resultado === 'derrota') obs.push('**perdido com vantagem de compra**');
    const lr = log.rounds?.find((x) => x.numero === r.numero);
    const principal = [...(lr?.observacoes ?? [])].sort((a, b) => (b.gravidade ?? 0) - (a.gravidade ?? 0) || Number(b.avaliacao === 'erro') - Number(a.avaliacao === 'erro'))[0];
    if (principal) obs.push(`(vídeo) ${curto(principal.descricao)}`);

    const e = r.minha_economia ?? {};
    const compra = `${e.arma ?? '?'}${e.colete ? ` + ${e.colete}` : ''} · ${r.compra.media_nos} (${r.compra.nos}) x ${r.compra.media_eles} (${r.compra.eles})`;
    L.push(`| ${r.numero} | ${capitalizar(r.lado)} | ${cel(compra)} | ${capitalizar(r.resultado)} | ${cel(fez)} | ${cel(obs.join('; ') || '-')} |`);
  }
  return L.join('\n') + '\n';
}

/** Timestamps MM:SS que aparecem nas fontes da partida. */
export function timestampsDasFontes(log, mira = []) {
  const ts = new Set();
  for (const e of log.eventos_api_no_video ?? []) ts.add(e.t_video);
  for (const r of log.rounds ?? []) {
    for (const x of [...(r.eventos ?? []), ...(r.observacoes ?? [])]) ts.add(x.t);
    for (const t of [r.inicio_compra, r.inicio_acao, r.minha_morte]) if (t) ts.add(t);
  }
  for (const d of mira) ts.add(d.t_video);
  return [...ts].filter(Boolean);
}

/** Confere ids de Princípio e timestamps do relatório contra as fontes. */
export function validarRelatorio(texto, { principiosMd, timestamps, folgaS = 3 }) {
  const idsBase = new Set(principiosMd.match(/\b[A-Z]{2,5}-\d{2}\b/g) ?? []);
  const idsUsados = [...new Set(texto.match(/\b[A-Z]{2,5}-\d{2}\b/g) ?? [])];
  const segFontes = timestamps.map(lerTimestamp).filter((s) => s != null);
  const tsUsados = [...new Set(texto.match(/\b\d{2}:\d{2}\b/g) ?? [])];
  return {
    ids_usados: idsUsados.length,
    ids_inventados: idsUsados.filter((i) => !idsBase.has(i)),
    timestamps_usados: tsUsados.length,
    timestamps_sem_base: tsUsados.filter((t) => !segFontes.some((s) => Math.abs(s - lerTimestamp(t)) <= folgaS)),
  };
}

/** Regras que o código impõe ao modelo grátis, além das do CLAUDE.md e da skill. */
export const REGRAS_DO_MODELO = `## Regras para usar o material cruzado
- A seção "Sinais entre rounds" é fato e foi calculada para você. Use-a:
  - Se você morreu em todos (ou quase todos) os rounds que o time perdeu, diga isso no Resumo.
  - Todo "PERDIDO COM VANTAGEM DE COMPRA" entra nos Erros (sozinho ou dentro de outro Erro): explique por que era um round ganhável e o que o jogador fez nele, mesmo que a morte dele não tenha sido isolada.
  - Uma sequência de 3 ou mais vitórias em que o jogador morreu pouco vira Acerto: diga o que ele fez diferente nesses rounds.
- Cite um Princípio só quando a regra dele descreve a situação (leia o texto do Princípio antes de citar o id).
- Na seção Mira, conte só o que foi unânime nas rodadas do Gemini; "incerto" não entra na contagem de cabeça, peito ou quina. Use o HS% e os acertos da Riot como confirmação.
- Use só timestamps que aparecem no material, no formato [MM:SS].
- Termine com um Foco só (um hábito) e um Treino com critério de sucesso em número.
- O campo \`relatorio\` traz o conteúdo completo do relatorio.md em Markdown, seguindo o modelo.`;

/** Como preencher os campos estruturados que alimentam o historico.json. */
export const REGRAS_DOS_ACHADOS = `## Campos para o histórico (além de \`relatorio\`)
- \`foco\`: o mesmo Foco do relatório, numa frase.
- \`erros\`: os mesmos Erros do relatório, mais o defeito principal da seção Mira. Para cada um:
  - \`id\`: o id de um erro já registrado (lista "HISTÓRICO" abaixo) quando for o mesmo problema de fundo, mesmo com outras palavras; senão "novo". Não crie um "novo" para algo que já está na lista.
  - \`nome\`: nome curto e geral, sem números (ex.: "Morrer longe do time, sem troca").
  - \`detalhe\`: o que aconteceu nesta partida, com o número que permite comparar (ex.: "6 mortes isoladas, 1 trocada").
  - \`principios\`: os ids de Princípio citados.
- \`fortes\`: os mesmos Acertos do relatório, no mesmo formato (ids F1, F2...).
- Na seção "Comparado ao seu histórico" do relatório, use as contagens do HISTÓRICO: diga o que se repetiu, o que é novo e o que melhorou (sumiu nesta partida).`;
