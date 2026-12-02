// O Gemini assiste a gravação da partida e gera o Log do Vídeo (partidas/<pasta>/log-video.json).
// Uso: npm run assistir -- <caminho-do-video> <pasta-da-partida>
// Pode ser rodado de novo: reaproveita o upload (48h) e as janelas já analisadas.
import { existsSync, readFileSync, writeFileSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import path from 'node:path';
import { env, garantirPasta, dormir, fail, formatarTimestamp } from './lib/config.mjs';
import { enviarVideo, buscarArquivo, gerarJSON } from './lib/gemini.mjs';
import { dividirEmJanelas, normalizarJanela, mesclarJanelas, calibrarSincronia, eventosApiNoVideo, paraLeitura } from './lib/log-video.mjs';

const MIME = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.avi': 'video/x-msvideo', '.mpg': 'video/mpeg', '.mpeg': 'video/mpeg' };
const LIMITE_GRATIS = 2 * 1024 ** 3;

const [videoArg, pastaArg] = process.argv.slice(2);
if (!videoArg || !pastaArg) fail('Uso: npm run assistir -- <caminho-do-video> <pasta-da-partida>');
const video = path.resolve(videoArg);
const pasta = path.resolve(pastaArg);
if (!existsSync(video)) fail(`Vídeo não encontrado: ${video}`);
if (!existsSync(path.join(pasta, 'dados.json'))) fail(`Falta ${pasta}\\dados.json — rode antes: npm run dados -- <match_id>`);

const ext = path.extname(video).toLowerCase();
if (ext === '.mkv') fail('O Gemini não aceita .mkv. No OBS: Arquivo → Remux de gravações (ou ative "remux automático para MP4" em Configurações → Avançado).');
const mimeType = MIME[ext];
if (!mimeType) fail(`Formato ${ext} não suportado. Use .mp4.`);
const tamanho = statSync(video).size;
if (tamanho > LIMITE_GRATIS) fail(`O vídeo tem ${(tamanho / 1024 ** 3).toFixed(2)} GB; o limite do plano grátis é 2 GB. Reduza o bitrate no OBS (docs/setup.md).`);

const dados = JSON.parse(readFileSync(path.join(pasta, 'dados.json'), 'utf8'));

// ---------- 1. Upload (reaproveita por até 47h) ----------
const arquivoUpload = path.join(pasta, 'upload.json');
let remoto = null;
if (existsSync(arquivoUpload)) {
  const salvo = JSON.parse(readFileSync(arquivoUpload, 'utf8'));
  const idadeH = (Date.now() - salvo.enviado_em) / 3.6e6;
  if (salvo.video === video && salvo.tamanho === tamanho && idadeH < 47) {
    remoto = await buscarArquivo(salvo.name);
    if (remoto?.state !== 'ACTIVE') remoto = null;
    else console.log('Reaproveitando o vídeo já enviado ao Google.');
  }
}
if (!remoto) {
  console.log(`Enviando ${(tamanho / 1024 ** 2).toFixed(0)} MB para o Google (fica lá por 48h)...`);
  remoto = await enviarVideo(video, mimeType);
  writeFileSync(arquivoUpload, JSON.stringify({ name: remoto.name, uri: remoto.uri, video, tamanho, enviado_em: Date.now() }));
}

// ---------- 2. Duração ----------
function duracaoMp4(arquivo) {
  // Lê o átomo "mvhd" do MP4 (fica no começo ou no fim do arquivo).
  const fd = openSync(arquivo, 'r');
  try {
    const bloco = 32 * 1024 ** 2;
    for (const pos of [0, Math.max(0, tamanho - bloco)]) {
      const buf = Buffer.alloc(Math.min(bloco, tamanho));
      readSync(fd, buf, 0, buf.length, pos);
      const i = buf.indexOf('mvhd');
      if (i < 0) continue;
      const versao = buf[i + 4];
      const escala = versao === 1 ? buf.readUInt32BE(i + 24) : buf.readUInt32BE(i + 16);
      const dur = versao === 1 ? Number(buf.readBigUInt64BE(i + 28)) : buf.readUInt32BE(i + 20);
      if (escala > 0 && dur > 0) return dur / escala; // MP4 fragmentado pode gravar 0 aqui
    }
  } finally {
    closeSync(fd);
  }
  return null;
}
const duracaoS =
  (parseFloat(remoto.videoMetadata?.videoDuration) || null) ??
  (ext === '.mp4' || ext === '.mov' ? duracaoMp4(video) : null) ??
  (dados.partida.duracao_min + 3) * 60;
console.log(`Duração do vídeo: ${formatarTimestamp(duracaoS)}`);

// ---------- 3. Contexto da partida para o Gemini ----------
function contextoRounds() {
  return dados.rounds
    .map((r) => {
      const partes = [`R${r.numero} (${r.lado}, placar antes ${r.placar_antes}, compra ${r.compra.nos} x ${r.compra.eles}): ${r.resultado}`];
      for (const k of r.meus_abates) partes.push(`você matou ${k.vitima} aos ${k.t} do round`);
      if (r.minha_morte) partes.push(`você morreu para ${r.minha_morte.por} aos ${r.minha_morte.t} do round em ${r.minha_morte.onde ?? '?'}`);
      if (r.plant) partes.push(`plant no ${r.plant.site} aos ${r.plant.t}`);
      return partes.join('; ');
    })
    .join('\n');
}

const CATEGORIAS = ['mira', 'movimentacao', 'posicionamento', 'decisao', 'utilitario', 'economia', 'comunicacao'];
const SCHEMA = {
  type: 'object',
  properties: {
    rounds: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          numero: { type: 'integer', description: 'Número do round (1 = primeiro). Use o placar do HUD para descobrir. 0 se não der para saber.' },
          placar_no_hud: { type: 'string', description: 'Placar mostrado no topo da tela, ex.: "5-3". Vazio se não visível.' },
          inicio_compra: { type: 'string', description: 'MM:SS em que começa a fase de compra deste round. Vazio se fora do trecho.' },
          inicio_acao: { type: 'string', description: 'MM:SS em que as barreiras caem e o round começa. Vazio se fora do trecho.' },
          minha_morte: { type: 'string', description: 'MM:SS em que o jogador gravado morre (tela vai para espectador). Vazio se não morreu.' },
          eventos: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                t: { type: 'string', description: 'MM:SS' },
                tipo: { type: 'string', enum: ['abate', 'morte', 'habilidade', 'plant', 'defuse', 'rotacao', 'comunicacao', 'compra', 'outro'] },
                descricao: { type: 'string' },
              },
              required: ['t', 'tipo', 'descricao'],
            },
          },
          observacoes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                t: { type: 'string', description: 'MM:SS' },
                categoria: { type: 'string', enum: CATEGORIAS },
                avaliacao: { type: 'string', enum: ['erro', 'acerto', 'neutro'] },
                gravidade: { type: 'integer', description: '1 = detalhe, 2 = importante, 3 = custou o round ou quase.' },
                descricao: { type: 'string', description: 'O que se vê/ouve, de forma concreta e verificável.' },
              },
              required: ['t', 'categoria', 'avaliacao', 'gravidade', 'descricao'],
            },
          },
        },
        required: ['numero', 'placar_no_hud', 'inicio_compra', 'inicio_acao', 'minha_morte', 'eventos', 'observacoes'],
      },
    },
    notas_gerais: { type: 'string', description: 'Padrões que se repetem neste trecho.' },
  },
  required: ['rounds', 'notas_gerais'],
};

function prompt(janela) {
  return `Você é o analista de vídeo de um coach de Valorant. O vídeo é a gravação em primeira pessoa de ${dados.eu.nome}, jogando de ${dados.eu.agente} no mapa ${dados.partida.mapa} (${dados.partida.modo}, rank ${dados.eu.rank ?? 'Platina'}). O áudio inclui o jogo e a comunicação de voz.

Você está recebendo o trecho de ${formatarTimestamp(janela.inicio)} a ${formatarTimestamp(janela.fim)} do vídeo completo. Informe TODOS os timestamps no formato MM:SS (ou H:MM:SS) contados a partir do INÍCIO DO VÍDEO COMPLETO.

Para cada round que aparece neste trecho, registre:
1. Os marcos: início da fase de compra, queda das barreiras, morte do jogador.
2. Eventos: abates e mortes (veja o kill feed), uso de habilidades do jogador, plant/defuse, rotações, callouts importantes.
3. Observações sobre o JOGADOR GRAVADO (não sobre os aliados), marcando erro, acerto ou neutro:
   - mira: altura da mira (na linha da cabeça ou apontada para o chão), pré-mira nos ângulos ao virar quinas, mira já no lugar onde o inimigo aparece, reação, troca de alvo.
   - movimentacao: atirar parado (counter-strafe) ou correndo, peek largo vs. curto, jiggle, barulho desnecessário (correr perto do inimigo).
   - posicionamento: exposto a vários ângulos ao mesmo tempo, longe do time (sem troca), repetindo o mesmo ângulo após ser visto, posição pós-plant.
   - utilitario: uso das habilidades de ${dados.eu.agente} (momento, local, se ajudou o time ou foi desperdiçado), habilidades não usadas antes de morrer.
   - decisao: duelo seco sem informação, rotação, salvar arma, retake, jogar o tempo, perseguir abate.
   - economia: o que comprou em relação ao time.
   - comunicacao: callouts úteis ou ausentes, informação dada após morrer.

Regras:
- Descreva o que dá para VER ou OUVIR; não invente. Se não tiver certeza, diga "parece" ou não registre.
- Seja específico: "segurou o ângulo de B Main com a mira na altura do peito e morreu para quem veio de cima" é útil; "precisa melhorar a mira" não é.
- Registre também os acertos.
- Ignore menus e telas de carregamento.

Dados oficiais da partida, para você se localizar (tempos contados a partir do início de cada round):
${contextoRounds()}

Escreva tudo em português do Brasil.`;
}

// ---------- 4. Analisa janela por janela ----------
const janelas = dividirEmJanelas(duracaoS, Number(env('GEMINI_JANELA_S', '900')), 30);
const pausaS = Number(env('GEMINI_PAUSA_S', '60'));
const pastaJanelas = garantirPasta(path.join(pasta, 'janelas'));
const normalizadas = [];
const uso = { entrada: 0, saida: 0, modelos: new Set() };

for (const [i, janela] of janelas.entries()) {
  const arquivoJanela = path.join(pastaJanelas, `janela-${i + 1}.json`);
  let bruto;
  if (existsSync(arquivoJanela)) {
    bruto = JSON.parse(readFileSync(arquivoJanela, 'utf8'));
    console.log(`Parte ${i + 1}/${janelas.length} já analisada (${formatarTimestamp(janela.inicio)}–${formatarTimestamp(janela.fim)}).`);
  } else {
    if (normalizadas.length && uso.entrada > 0 && pausaS > 0) {
      console.log(`  pausa de ${pausaS}s para respeitar o limite do plano grátis...`);
      await dormir(pausaS * 1000);
    }
    console.log(`Gemini assistindo a parte ${i + 1}/${janelas.length} (${formatarTimestamp(janela.inicio)}–${formatarTimestamp(janela.fim)})...`);
    const r = await gerarJSON({
      contents: [
        {
          role: 'user',
          parts: [
            { fileData: { fileUri: remoto.uri, mimeType }, videoMetadata: { startOffset: `${Math.floor(janela.inicio)}s`, endOffset: `${Math.ceil(janela.fim)}s` } },
            { text: prompt(janela) },
          ],
        },
      ],
      schema: SCHEMA,
    });
    bruto = { janela, modelo: r.modelo, uso: r.uso, resultado: r.dados };
    writeFileSync(arquivoJanela, JSON.stringify(bruto, null, 1));
    uso.entrada += r.uso?.promptTokenCount ?? 0;
    uso.saida += r.uso?.candidatesTokenCount ?? 0;
  }
  uso.modelos.add(bruto.modelo);
  normalizadas.push(normalizarJanela(bruto.resultado, janela));
}

// ---------- 5. Junta, sincroniza e salva ----------
const rounds = mesclarJanelas(normalizadas);
const sincronia = calibrarSincronia(rounds, dados.rounds);
const eventosApi = eventosApiNoVideo(rounds, dados.rounds, sincronia);

const log = {
  video,
  duracao: formatarTimestamp(duracaoS),
  modelos: [...uso.modelos],
  janelas: janelas.map((j, i) => ({ parte: i + 1, de: formatarTimestamp(j.inicio), ate: formatarTimestamp(j.fim), deslocamento_aplicado_s: normalizadas[i].deslocamento_aplicado_s })),
  sincronia,
  notas_gerais: normalizadas.map((n) => n.notas_gerais).filter(Boolean),
  rounds: paraLeitura(rounds),
  eventos_api_no_video: eventosApi,
};
writeFileSync(path.join(pasta, 'log-video.json'), JSON.stringify(log, null, 1));

const identificados = rounds.filter((r) => r.numero > 0).length;
const nObs = rounds.reduce((a, r) => a + r.observacoes.length, 0);
console.log(`\n✔ Log do Vídeo: ${identificados}/${dados.rounds.length} rounds identificados, ${nObs} observações → ${path.join(pasta, 'log-video.json')}`);
console.log(
  sincronia.calibrado
    ? `  sincronia API↔vídeo calibrada (base: ${sincronia.base}, resíduo ~${sincronia.residuo_s}s em ${sincronia.amostras} mortes)`
    : `  ⚠ sincronia API↔vídeo NÃO calibrada (${sincronia.amostras} amostras) — os tempos de eventos_api_no_video são estimativas.`,
);
if (uso.entrada) console.log(`  tokens nesta execução: ${uso.entrada.toLocaleString('pt-BR')} entrada / ${uso.saida.toLocaleString('pt-BR')} saída`);
