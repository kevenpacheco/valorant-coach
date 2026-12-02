import assert from 'node:assert/strict';
import { test } from 'node:test';
import { incrementar, maiorVersao, planejarVersoes, tipoDeIncremento } from './lib/versao.mjs';

test('tipo de incremento segue o Conventional Commits', () => {
  assert.equal(tipoDeIncremento('feat: nova análise'), 'minor');
  assert.equal(tipoDeIncremento('feat(mira): votação'), 'minor');
  assert.equal(tipoDeIncremento('fix: corrige sincronia'), 'patch');
  assert.equal(tipoDeIncremento('chore: limpeza'), 'patch');
  assert.equal(tipoDeIncremento('mensagem fora do padrão'), 'patch');
  assert.equal(tipoDeIncremento('feat!: muda o formato'), 'major');
  assert.equal(tipoDeIncremento('refactor(dados)!: muda o json'), 'major');
  assert.equal(tipoDeIncremento('fix: algo\n\nBREAKING CHANGE: remove campo'), 'major');
});

test('incrementar zera as casas à direita', () => {
  assert.equal(incrementar('v0.2.3', 'patch'), 'v0.2.4');
  assert.equal(incrementar('v0.2.3', 'minor'), 'v0.3.0');
  assert.equal(incrementar('v0.2.3', 'major'), 'v1.0.0');
});

test('maior versão compara números, não texto', () => {
  assert.equal(maiorVersao(['v0.9.0', 'v0.10.0', 'v0.2.0', 'outra']), 'v0.10.0');
  assert.equal(maiorVersao([]), undefined);
});

test('sem tags, o primeiro commit é v0.0.0 e cada commit seguinte sobe', () => {
  const commits = ['chore: inicial', 'feat: a', 'fix: b', 'docs: c'].map((mensagem) => ({ mensagem }));
  assert.deepEqual(
    planejarVersoes(undefined, commits).map((c) => c.versao),
    ['v0.0.0', 'v0.1.0', 'v0.1.1', 'v0.1.2'],
  );
});

test('com tag anterior, continua a partir dela', () => {
  assert.equal(planejarVersoes('v0.1.2', [{ mensagem: 'feat: d' }])[0].versao, 'v0.2.0');
});
