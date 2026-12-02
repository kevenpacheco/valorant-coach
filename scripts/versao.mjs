// Cria uma tag de versão para cada commit ainda sem versão.
// Uso: node scripts/versao.mjs            (só mostra o que faria)
//      node scripts/versao.mjs --aplicar  (cria as tags e envia para o origin)
import { execFileSync } from 'node:child_process';
import { ehTagDeVersao, maiorVersao, planejarVersoes } from './lib/versao.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const linhas = (texto) => texto.split('\n').filter(Boolean);

const tags = linhas(git('tag', '--list')).filter(ehTagDeVersao);
const pendentes = linhas(git('rev-list', '--reverse', '--topo-order', 'HEAD', '--not', ...tags, '--'));
const commits = pendentes.map((sha) => ({ sha, mensagem: git('log', '-1', '--format=%B', sha) }));
const plano = planejarVersoes(maiorVersao(tags), commits);

if (plano.length === 0) {
  console.log('Nenhum commit novo para versionar.');
  process.exit(0);
}

for (const { sha, versao, mensagem } of plano) {
  console.log(`${versao}  ${sha.slice(0, 7)}  ${mensagem.split('\n')[0]}`);
}

if (!process.argv.includes('--aplicar')) {
  console.log('\nSimulação: nada foi criado. Use --aplicar para criar e enviar as tags.');
  process.exit(0);
}

for (const { sha, versao } of plano) git('tag', versao, sha);
git('push', '--atomic', 'origin', ...plano.map(({ versao }) => `refs/tags/${versao}`));
console.log(`\n${plano.length} tag(s) enviada(s). Versão atual: ${plano.at(-1).versao}`);
