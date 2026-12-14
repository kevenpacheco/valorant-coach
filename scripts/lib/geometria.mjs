// Contas sobre posições do jogo. Sem efeitos ao importar: o painel (web/) também usa.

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

/** Callouts de um mapa no índice do callouts.json, buscando por uuid ou nome (inglês ou pt-BR). */
export function calloutsNoIndice(indice, mapa) {
  const chave = indice.chaves[mapa?.id] ?? indice.chaves[String(mapa?.name ?? mapa ?? '').toLowerCase()];
  return chave ? indice.mapas[chave].callouts : [];
}
