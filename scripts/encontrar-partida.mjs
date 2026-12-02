// Descobre qual partida da Riot corresponde a uma gravação, pela data/hora.
// Uso: npm run encontrar -- [caminho-do-video]   (sem caminho: vídeo mais recente de PASTA_GRAVACOES)
import { readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { env, fail } from './lib/config.mjs';
import { listarPartidas, acharEu } from './lib/henrik.mjs';

const EXTENSOES = /\.(mp4|mov|webm|mkv|avi)$/i;

function videoMaisRecente() {
  const pasta = env('PASTA_GRAVACOES');
  if (!existsSync(pasta)) fail(`PASTA_GRAVACOES não existe: ${pasta}`);
  const videos = readdirSync(pasta)
    .filter((f) => EXTENSOES.test(f))
    .map((f) => ({ f: path.join(pasta, f), m: statSync(path.join(pasta, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m);
  if (!videos.length) fail(`Nenhum vídeo em ${pasta}`);
  return videos[0].f;
}

/** O OBS nomeia como "2026-11-27 21-14-03.mp4" (horário de início da gravação). */
function inicioPeloNome(arquivo) {
  const m = path.basename(arquivo).match(/(\d{4})-(\d{2})-(\d{2})[ _T](\d{2})-(\d{2})-(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null;
}

const video = process.argv[2] ? path.resolve(process.argv[2]) : videoMaisRecente();
if (!existsSync(video)) fail(`Vídeo não encontrado: ${video}`);
const fimGravacao = new Date(statSync(video).mtimeMs);
const inicioGravacao = inicioPeloNome(video);

console.log(`Vídeo: ${video}`);
console.log(inicioGravacao ? `Gravação iniciada em ${inicioGravacao.toLocaleString('pt-BR')} (pelo nome do arquivo)` : `Gravação terminou por volta de ${fimGravacao.toLocaleString('pt-BR')} (pela data do arquivo)`);

const partidas = await listarPartidas(10);
if (!partidas.length) fail('A HenrikDev não retornou partidas para esse Riot ID.');

const candidatas = partidas
  .map((p) => {
    const inicio = new Date(p.metadata.started_at);
    const fim = new Date(inicio.getTime() + (p.metadata.game_length_in_ms ?? 0));
    // Com início pelo nome: a partida começa logo depois que a gravação começa. Sem ele: a partida termina antes do arquivo ser salvo.
    const erroMin = inicioGravacao ? Math.abs(inicio - inicioGravacao) / 60000 : Math.abs(fimGravacao - fim) / 60000;
    const eu = acharEu(p);
    const meuTime = p.teams.find((t) => t.team_id === eu.team_id);
    return {
      match_id: p.metadata.match_id,
      mapa: p.metadata.map?.name,
      modo: p.metadata.queue?.name ?? p.metadata.queue?.id,
      inicio,
      agente: eu.agent?.name,
      placar: `${meuTime?.rounds?.won}-${meuTime?.rounds?.lost}`,
      kda: `${eu.stats?.kills}/${eu.stats?.deaths}/${eu.stats?.assists}`,
      erroMin,
    };
  })
  .sort((a, b) => a.erroMin - b.erroMin);

console.log('\nPartidas recentes (mais provável primeiro):');
for (const c of candidatas.slice(0, 5)) {
  console.log(`  ${c === candidatas[0] ? '→' : ' '} ${c.inicio.toLocaleString('pt-BR')} · ${c.mapa} · ${c.modo} · ${c.agente} · ${c.placar} · KDA ${c.kda} · diferença ${Math.round(c.erroMin)} min · ${c.match_id}`);
}
const melhor = candidatas[0];
if (melhor.erroMin > 30) console.log('\n⚠ Nenhuma partida bate bem com o horário do vídeo (diferença > 30 min). Confira antes de seguir.');
console.log(`\nMATCH_ID=${melhor.match_id}`);
console.log(`VIDEO=${video}`);
