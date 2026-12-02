import { existsSync, readFileSync } from 'node:fs';
import { caminho } from './config.mjs';

let indice;

function carregar() {
  if (indice) return indice;
  const arquivo = caminho('conhecimento', 'jogo', 'callouts.json');
  if (!existsSync(arquivo)) throw new Error('Rode `npm run jogo` antes: falta conhecimento/jogo/callouts.json.');
  indice = JSON.parse(readFileSync(arquivo, 'utf8'));
  return indice;
}

/** Lista de callouts do mapa, buscando por uuid ou nome (inglês ou pt-BR). */
export function calloutsDoMapa(mapa) {
  const idx = carregar();
  const chave = idx.chaves[mapa?.id] ?? idx.chaves[String(mapa?.name ?? mapa ?? '').toLowerCase()];
  return chave ? idx.mapas[chave].callouts : [];
}

/** Nome da região mais próxima de uma posição (x,y) em coordenadas do jogo. */
export function calloutMaisProximo(callouts, pos) {
  if (!pos || !callouts.length) return null;
  let melhor = null;
  let menor = Infinity;
  for (const c of callouts) {
    const d = (c.x - pos.x) ** 2 + (c.y - pos.y) ** 2;
    if (d < menor) {
      menor = d;
      melhor = c.nome;
    }
  }
  return melhor;
}

/** Distância em metros entre duas posições do jogo (100 unidades = 1 m). */
export const distanciaM = (a, b) => (a && b ? Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 100) : null);
