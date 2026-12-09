// Registra uma partida analisada no historico.json e regenera as seções do perfil.md.
// Uso: node scripts/perfil.mjs <pasta-da-partida> [achados.json]
//      node scripts/perfil.mjs            (só regenera o perfil.md a partir do historico.json)
// O achados.json (padrão: <pasta>/achados.json) é escrito por quem analisou; formato em scripts/lib/historico.mjs.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fail } from './lib/config.mjs';
import { ARQ_PERFIL, regenerarPerfil, registrarEAtualizar } from './lib/perfil.mjs';

const [pastaArg, achadosArg] = process.argv.slice(2);
if (!pastaArg) {
  regenerarPerfil();
  console.log(`Perfil regenerado: ${ARQ_PERFIL}`);
  process.exit(0);
}

const pasta = path.resolve(pastaArg);
const arqAchados = path.resolve(achadosArg ?? path.join(pasta, 'achados.json'));
if (!existsSync(path.join(pasta, 'dados.json'))) fail(`Falta ${path.join(pasta, 'dados.json')}.`);
if (!existsSync(arqAchados)) fail(`Falta ${arqAchados} (formato em scripts/lib/historico.mjs).`);

const achados = JSON.parse(readFileSync(arqAchados, 'utf8'));
const h = registrarEAtualizar(pasta, achados);
const p = h.partidas.find((x) => pasta.replace(/\\/g, '/').endsWith(x.pasta));
console.log(`Partida registrada (${p?.data} ${p?.mapa}, ${p?.erros.length} erros, ${p?.fortes.length} pontos fortes). Histórico com ${h.partidas.length} partida(s).`);
console.log(`Perfil atualizado: ${ARQ_PERFIL}`);
