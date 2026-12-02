// Regras de versionamento: Semantic Versioning a partir de Conventional Commits.

export const VERSAO_INICIAL = 'v0.0.0';

const TAG = /^v(\d+)\.(\d+)\.(\d+)$/;
const CABECALHO = /^(\w+)(\([^)]*\))?(!)?:/;
const RODAPE_QUEBRA = /^BREAKING[ -]CHANGE:/m;

/** 'major' | 'minor' | 'patch'. Todo commit sobe a versão; o padrão é patch. */
export function tipoDeIncremento(mensagem) {
  const [, tipo, , exclamacao] = CABECALHO.exec(mensagem) ?? [];
  if (exclamacao || RODAPE_QUEBRA.test(mensagem)) return 'major';
  return tipo?.toLowerCase() === 'feat' ? 'minor' : 'patch';
}

export function incrementar(versao, incremento) {
  const [major, minor, patch] = TAG.exec(versao).slice(1).map(Number);
  if (incremento === 'major') return `v${major + 1}.0.0`;
  if (incremento === 'minor') return `v${major}.${minor + 1}.0`;
  return `v${major}.${minor}.${patch + 1}`;
}

export const ehTagDeVersao = (tag) => TAG.test(tag);

export function maiorVersao(tags) {
  const partes = (tag) => TAG.exec(tag).slice(1).map(Number);
  return tags
    .filter(ehTagDeVersao)
    .sort((a, b) => {
      const [x, y] = [partes(a), partes(b)];
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
    })
    .at(-1);
}

/** Dá uma versão a cada commit, em ordem do mais antigo para o mais novo. */
export function planejarVersoes(ultimaVersao, commits) {
  let atual = ultimaVersao;
  return commits.map((commit) => {
    atual = atual ? incrementar(atual, tipoDeIncremento(commit.mensagem)) : VERSAO_INICIAL;
    return { ...commit, versao: atual };
  });
}
