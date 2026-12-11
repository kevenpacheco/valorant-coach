/** Abra a página com ?mock=empty para ver o estado vazio. Sai junto com os dados fictícios. */
export function isMockEmpty() {
  return new URLSearchParams(window.location.search).get('mock') === 'empty';
}
