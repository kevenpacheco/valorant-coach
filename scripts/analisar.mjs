// Análise da partida por um modelo grátis (Gemini), sem o Claude Code: alternativa ao /analisar-partida.
// O código cruza dados.json, log-video.json e mira-duelos.json e calcula os sinais entre rounds;
// o Gemini só interpreta e escreve o relatório. Ids de Princípio e timestamps são conferidos no fim.
// Uso: node scripts/analisar.mjs <pasta-da-partida> [--saida <arquivo.md>] [--material]
//   --saida     onde gravar (padrão: relatorio.md; se já existir, relatorio-gemini.md)
//   --material  só grava o material cruzado (material-analise.md), sem chamar o Gemini
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { caminho, env, fail } from './lib/config.mjs';
import { gerarJSON, listaModelos } from './lib/gemini.mjs';
import { cruzarMaterial, nomesHabilidades, REGRAS_DO_MODELO, secaoDoAgente, timestampsDasFontes, trecho, validarRelatorio } from './lib/analise.mjs';

const { positionals, values: op } = parseArgs({
  allowPositionals: true,
  options: { saida: { type: 'string' }, material: { type: 'boolean', default: false } },
});
const [pastaArg] = positionals;
if (!pastaArg) fail('Uso: node scripts/analisar.mjs <pasta-da-partida> [--saida <arquivo.md>] [--material]');
const pasta = path.resolve(pastaArg);

const lerJSON = (nome, obrigatorio = true) => {
  const f = path.join(pasta, nome);
  if (!existsSync(f)) {
    if (obrigatorio) fail(`Falta ${f}. Rode antes os passos de dados e vídeo (veja .claude/skills/analisar-partida/SKILL.md).`);
    return null;
  }
  return JSON.parse(readFileSync(f, 'utf8'));
};
const lerMd = (rel) => readFileSync(caminho(rel), 'utf8');

const dados = lerJSON('dados.json');
const log = lerJSON('log-video.json');
const mira = lerJSON('mira-duelos.json', false) ?? [];
if (!mira.length) console.warn('· Sem mira-duelos.json: a seção Mira vai se apoiar só nos dados da Riot e no log do vídeo.');

const principiosMd = lerMd('conhecimento/principios.md');
const secaoAgente = secaoDoAgente(lerMd('conhecimento/jogo/agentes.md'), dados.eu.agente);
const nomes = nomesHabilidades(secaoAgente);
const perfil = existsSync(caminho('perfil.md')) ? lerMd('perfil.md') : '(ainda não há perfil: esta é a primeira partida analisada)';

const material = cruzarMaterial({ dados, log, mira, nomes });
writeFileSync(path.join(pasta, 'material-analise.md'), material);
if (op.material) {
  console.log(`Material cruzado gravado em ${path.join(pasta, 'material-analise.md')}`);
  process.exit(0);
}

// As regras vêm das mesmas fontes que o Claude usa, para as duas análises evoluírem juntas.
const claudeMd = lerMd('CLAUDE.md');
const skill = lerMd('.claude/skills/analisar-partida/SKILL.md');
const regras = trecho(claudeMd, '## Regras de análise');
const passos = trecho(skill, '## 5. Escolher os Achados', '## 7.');
if (!regras || !passos) fail('Não achei as regras em CLAUDE.md ("## Regras de análise") ou na skill ("## 5. Escolher os Achados").');

const prompt = `Você é o coach de Valorant do jogador. Fala português do Brasil, direto e honesto, como um coach que quer ver o aluno subir: aponta o erro sem rodeio, reconhece o acerto e sempre diz COMO corrigir.

${regras}

${passos}

${REGRAS_DO_MODELO}

=== perfil.md ===
${perfil}

=== conhecimento/principios.md ===
${principiosMd}

=== conhecimento/jogo/agentes.md (só ${dados.eu.agente}) ===
${secaoAgente || '(agente não encontrado)'}

=== MATERIAL DA PARTIDA ===
${material}`;

const SCHEMA = { type: 'object', properties: { relatorio: { type: 'string', description: 'Conteúdo completo do relatorio.md em Markdown' } }, required: ['relatorio'] };
const preferido = env('GEMINI_MODELO_ANALISE', 'gemini-3.8-flash');
const modelos = [preferido, ...listaModelos().filter((m) => m !== preferido)];
const timestamps = timestampsDasFontes(log, mira);

console.log(`Analisando ${dados.partida.mapa} · ${dados.eu.agente} · ${dados.partida.placar}...`);
let { dados: resposta, modelo, uso } = await gerarJSON({ contents: prompt, schema: SCHEMA, modelos });
let texto = resposta.relatorio;
let validacao = validarRelatorio(texto, { principiosMd, timestamps });

// Uma segunda chance quando o relatório cita id ou timestamp que não existe.
if (validacao.ids_inventados.length || validacao.timestamps_sem_base.length) {
  console.warn(`· O relatório citou coisas que não existem (ids: ${validacao.ids_inventados.join(', ') || '-'}; timestamps: ${validacao.timestamps_sem_base.join(', ') || '-'}). Pedindo correção...`);
  const correcao = `${prompt}

=== SEU RELATÓRIO ANTERIOR ===
${texto}

=== CORRIJA ===
Reescreva o relatório inteiro sem estes itens, que não existem nas fontes: ids de Princípio ${validacao.ids_inventados.join(', ') || '(nenhum)'}; timestamps ${validacao.timestamps_sem_base.join(', ') || '(nenhum)'}. Troque por um id ou timestamp que exista no material, ou tire a citação.`;
  ({ dados: resposta, modelo, uso } = await gerarJSON({ contents: correcao, schema: SCHEMA, modelos }));
  texto = resposta.relatorio;
  validacao = validarRelatorio(texto, { principiosMd, timestamps });
}

const padrao = existsSync(path.join(pasta, 'relatorio.md')) ? 'relatorio-gemini.md' : 'relatorio.md';
const saida = path.resolve(pasta, op.saida ?? padrao);
writeFileSync(saida, texto.trim() + '\n');

console.log(`\nRelatório (${modelo}) gravado em ${saida}`);
console.log(`Tokens: entrada ${uso?.promptTokenCount ?? '?'} · saída ${uso?.candidatesTokenCount ?? '?'} · raciocínio ${uso?.thoughtsTokenCount ?? '?'}`);
console.log(`Conferência: ${validacao.ids_usados} ids de Princípio (inexistentes: ${validacao.ids_inventados.join(', ') || 'nenhum'}) · ${validacao.timestamps_usados} timestamps (sem base: ${validacao.timestamps_sem_base.join(', ') || 'nenhum'})`);
