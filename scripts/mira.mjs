// Gemini revisa a MIRA duelo a duelo (cada abate e morte) e gera partidas/<pasta>/mira-duelos.json.
// Uso: node scripts/mira.mjs <pasta-da-partida> [--rodadas N] [--fps N] [--alta] [--duelos 2,6,12]
//   (no PowerShell, `npm run mira -- ...` perde os parâmetros com "--"; chame o node direto)
//   (depois de npm run assistir; reaproveita o upload e os duelos já analisados)
//   --rodadas N  quantas vezes o Gemini analisa cada duelo (padrão 3). Só conta o que é unânime (ver lib/mira.mjs).
//   --fps N      quadros por segundo enviados ao Gemini (padrão 5)
//   --alta       MEDIA_RESOLUTION_HIGH (~270 tokens/quadro em vez de ~70)
//   --duelos     só esses duelos (números de 1 a N, na ordem do vídeo)
//   Fora do padrão (5 q/s, resolução padrão), os arquivos ganham sufixo (ex.: mira-duelos-f10-alta.json) e não sobrescrevem a análise principal.
//   Cada rodada fica em janelas/mira-NN[sufixo][-rK].json (rodada 1 sem -rK), então dá para retomar.
//   Não avalia movimento (MOV-01): o Gemini responde "parado" quase sempre (ver CLAUDE.md).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { positionals, values: op } = parseArgs({
  allowPositionals: true,
  options: { fps: { type: 'string', default: '5' }, alta: { type: 'boolean', default: false }, duelos: { type: 'string' }, rodadas: { type: 'string', default: '3' } },
});
const [pastaArg] = positionals;
if (!pastaArg) throw new Error('Uso: node scripts/mira.mjs <pasta-da-partida> [--rodadas N] [--fps N] [--alta] [--duelos 2,6,12]');
const FPS = Number(op.fps);
if (!(FPS > 0 && FPS <= 24)) throw new Error('--fps precisa ser um número entre 0 e 24.');
const RODADAS = Number(op.rodadas);
if (!(Number.isInteger(RODADAS) && RODADAS >= 1 && RODADAS <= 5)) throw new Error('--rodadas precisa ser um inteiro de 1 a 5.');
const escolhidos = op.duelos ? new Set(op.duelos.split(',').map(Number)) : null;
const sufixo = FPS === 5 && !op.alta ? '' : `-f${FPS}${op.alta ? '-alta' : ''}`;
const lib = (f) => import(`./lib/${f}`);
const { gerarJSON, buscarArquivo } = await lib('gemini.mjs');
const { consolidarRodadas } = await lib('mira.mjs');
const { MediaResolution } = await import('@google/genai');
const { dormir, lerTimestamp, formatarTimestamp } = await lib('config.mjs');

const pasta = path.resolve(pastaArg);
const dados = JSON.parse(readFileSync(path.join(pasta, 'dados.json'), 'utf8'));
const log = JSON.parse(readFileSync(path.join(pasta, 'log-video.json'), 'utf8'));
const upload = JSON.parse(readFileSync(path.join(pasta, 'upload.json'), 'utf8'));
const remoto = await buscarArquivo(upload.name);
if (remoto?.state !== 'ACTIVE') throw new Error('Upload expirou; rode npm run assistir de novo.');

const duelos = log.eventos_api_no_video
  .filter((e) => e.tipo === 'abate' || e.tipo === 'morte')
  .map((e) => {
    const r = dados.rounds.find((x) => x.numero === e.round);
    const info = e.tipo === 'morte' ? r.minha_morte : r.meus_abates.find((k) => e.descricao.includes(k.vitima.split(' ')[0]));
    return { ...e, s: lerTimestamp(e.t_video), info, arma: e.tipo === 'morte' ? r.minha_economia.arma : info?.arma };
  })
  .sort((a, b) => a.s - b.s);

const SCHEMA = {
  type: 'object',
  properties: {
    duelo_visivel: { type: 'boolean', description: 'false se o duelo não aparece no trecho (tela de espectador, menu, fumaça cobrindo tudo).' },
    altura_mira_antes: { type: 'string', enum: ['cabeca', 'pescoco', 'peito', 'abaixo_do_peito', 'chao', 'nao_visivel'], description: 'Altura da mira em relação à cabeça do inimigo quando ele aparece, ANTES de qualquer correção.' },
    pre_mira: { type: 'string', enum: ['na_quina', 'perto', 'longe_precisou_arrastar', 'nao_visivel'], description: 'Onde a mira estava em relação ao ponto onde o inimigo apareceu.' },
    correcao_vertical: { type: 'string', enum: ['nenhuma', 'pequena', 'grande', 'nao_visivel'], description: 'Precisou subir/descer a mira para acertar?' },
    abertura: { type: 'string', enum: ['A_D_lateral', 'W_diagonal', 'parado_segurando', 'jiggle', 'nao_visivel'], description: 'Como saiu da cobertura / se expôs.' },
    disparo: { type: 'string', enum: ['tap', 'burst', 'spray_curto', 'spray_longo', 'nao_atirou', 'nao_visivel'] },
    agachou: { type: 'boolean' },
    quem_atirou_primeiro: { type: 'string', enum: ['jogador', 'inimigo', 'simultaneo', 'nao_visivel'] },
    errou_tiros: { type: 'string', description: 'Quantos/quais tiros pareceram errar e para onde foram (acima, ao lado, no corpo). Vazio se não deu para ver.' },
    descricao: { type: 'string', description: '2-3 frases concretas do que se vê no duelo, só sobre a mira e a mecânica do jogador.' },
    ponto_forte: { type: 'string', description: 'O que ele fez bem na mecânica, se algo. Vazio se nada.' },
    ponto_fraco: { type: 'string', description: 'O principal defeito mecânico neste duelo, se algum. Vazio se nada.' },
    confianca: { type: 'string', enum: ['alta', 'media', 'baixa'], description: 'Quão bem deu para ver a mira e o movimento neste trecho.' },
  },
  required: ['duelo_visivel', 'altura_mira_antes', 'pre_mira', 'correcao_vertical', 'abertura', 'disparo', 'agachou', 'quem_atirou_primeiro', 'errou_tiros', 'descricao', 'ponto_forte', 'ponto_fraco', 'confianca'],
};

const prompt = (d, ini, fim) => `Você é um analista de MIRA de Valorant. O vídeo é a gravação em primeira pessoa de ${dados.eu.nome} (${dados.eu.agente}, ${dados.eu.rank}). Você está vendo um trecho curto, de ${formatarTimestamp(ini)} a ${formatarTimestamp(fim)} do vídeo, que contém UM duelo:

${d.tipo === 'abate' ? `O JOGADOR MATA ${d.info?.vitima ?? 'um inimigo'}` : `O JOGADOR MORRE para ${d.info?.por ?? 'um inimigo'} (arma do inimigo: ${d.info?.arma ?? '?'})`} por volta de ${d.t_video}. Arma do jogador: ${d.arma ?? '?'}. Distância: ~${d.info?.distancia_m ?? '?'} m. Round ${d.round}.

Avalie SOMENTE a mecânica de mira do jogador nesse duelo, olhando a mira (crosshair, no centro da tela) quadro a quadro:
- Altura da mira: quando o inimigo aparece, a mira já está na linha da cabeça, no pescoço, no peito ou no chão? Precisou subir ou descer?
- Pré-mira: a mira estava encostada na quina/onde o inimigo surgiu, ou ele precisou arrastar lateralmente?
- Abertura: saiu da cobertura de lado (A/D) ou andando para frente na diagonal (W)? Segurava parado?
- Disparo: tap, burst, spray curto ou spray longo? Os tiros subiram demais?
- Agachou no duelo? Quem atirou primeiro?

Regras: descreva só o que dá para VER. Se a mira ou o inimigo não estiverem visíveis, use "nao_visivel" e confiança baixa. Não invente. Português do Brasil.`;

const saida = path.join(pasta, 'janelas');
let chamadas = 0;

/** Uma rodada do Gemini sobre o duelo `i`; reaproveita o arquivo se já existir. */
async function analisarRodada(i, d, k) {
  const arq = path.join(saida, `mira-${String(i + 1).padStart(2, '0')}${sufixo}${k > 1 ? `-r${k}` : ''}.json`);
  if (existsSync(arq)) return { duelo: i + 1, ...JSON.parse(readFileSync(arq, 'utf8')) };
  if (chamadas++ > 0) await dormir(20_000);
  const ini = Math.max(0, d.s - 10), fim = d.s + 3;
  console.log(`Duelo ${i + 1}/${duelos.length}, rodada ${k}/${RODADAS}: R${d.round} ${d.tipo} ${d.t_video}...`);
  const g = await gerarJSON({
    contents: [{ role: 'user', parts: [
      { fileData: { fileUri: remoto.uri, mimeType: 'video/mp4' }, videoMetadata: { startOffset: `${ini}s`, endOffset: `${fim}s`, fps: FPS } },
      { text: prompt(d, ini, fim) },
    ] }],
    schema: SCHEMA,
    baixaResolucao: false,
    ...(op.alta ? { resolucao: MediaResolution.MEDIA_RESOLUTION_HIGH } : {}),
  });
  const r = { duelo: i + 1, round: d.round, tipo: d.tipo, t_video: d.t_video, arma: d.arma, distancia_m: d.info?.distancia_m, oponente: d.tipo === 'morte' ? d.info?.por : d.info?.vitima, fps: FPS, resolucao: op.alta ? 'alta' : 'padrao', modelo: g.modelo, tokens: g.uso?.promptTokenCount, tokens_video: g.uso?.promptTokensDetails?.find((x) => x.modality === 'VIDEO')?.tokenCount, ...g.dados };
  writeFileSync(arq, JSON.stringify(r, null, 1));
  return r;
}

const resultados = [];
for (const [i, d] of duelos.entries()) {
  if (escolhidos && !escolhidos.has(i + 1)) continue;
  const rodadas = [];
  for (let k = 1; k <= RODADAS; k++) rodadas.push(await analisarRodada(i, d, k));
  resultados.push(RODADAS > 1 ? consolidarRodadas(rodadas) : rodadas[0]);
}
const arqFinal = path.join(pasta, `mira-duelos${sufixo}.json`);
writeFileSync(arqFinal, JSON.stringify(resultados, null, 1));
const incertos = resultados.filter((r) => r.campos_incertos?.length).length;
console.log(`\n✔ ${resultados.length} duelos (${RODADAS} rodada(s); ${incertos} com algum campo incerto) → ${arqFinal}`);
