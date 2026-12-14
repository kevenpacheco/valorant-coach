import { existsSync, readFileSync } from 'node:fs';
import { caminho } from './config.mjs';
import { calloutsNoIndice } from './geometria.mjs';

let indice;

function carregar() {
  if (indice) return indice;
  const arquivo = caminho('conhecimento', 'jogo', 'callouts.json');
  if (!existsSync(arquivo)) throw new Error('Rode `npm run jogo` antes: falta conhecimento/jogo/callouts.json.');
  indice = JSON.parse(readFileSync(arquivo, 'utf8'));
  return indice;
}

/** Lista de callouts do mapa, buscando por uuid ou nome (inglês ou pt-BR). */
export const calloutsDoMapa = (mapa) => calloutsNoIndice(carregar(), mapa);

export { calloutMaisProximo, distanciaM } from './geometria.mjs';
