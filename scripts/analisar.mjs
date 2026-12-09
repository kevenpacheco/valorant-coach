// Análise da partida por um modelo grátis (Gemini), sem o Claude Code: alternativa ao /analisar-partida.
// O código cruza dados.json, log-video.json e mira-duelos.json e calcula os sinais entre rounds;
// o Gemini só interpreta e escreve o relatório. Ids de Princípio e timestamps são conferidos no fim.
// Depois: grava rounds.md (montado em código), achados.json, registra no historico.json e regenera o perfil.md.
// Uso: node scripts/analisar.mjs <pasta-da-partida> [--perfil] [--material]
//   Se a pasta já tem relatorio.md (ex.: análise do Claude), grava relatorio-gemini.md e achados-gemini.json
//   e NÃO mexe no perfil; --perfil força o registro desta análise no histórico.
//   --material  só grava o material cruzado (material-analise.md), sem chamar o Gemini.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { caminho, env, fail } from './lib/config.mjs';
import { gerarJSON, listaModelos } from './lib/gemini.mjs';
import { cruzarMaterial, nomesHabilidades, REGRAS_DO_MODELO, REGRAS_DOS_ACHADOS, roundsMd, secaoDoAgente, timestampsDasFontes, trecho, validarRelatorio } from './lib/analise.mjs';
import { catalogoParaPrompt } from './lib/historico.mjs';
import { ARQ_PERFIL, lerHistorico, registrarEAtualizar } from './lib/perfil.mjs';

const { positionals, values: op } = parseArgs({
  allowPositionals: true,
  options: { perfil: { type: 'boolean', default: false }, material: { type: 'boolean', default: false } },
});
const [pastaArg] = positionals;
if (!pastaArg) fail('Uso: node scripts/analisar.mjs <pasta-da-partida> [--perfil] [--material]');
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
const perfil = existsSync(ARQ_PERFIL) ? readFileSync(ARQ_PERFIL, 'utf8') : '(ainda não há perfil: esta é a primeira partida analisada)';
const historico = lerHistorico();

const material = cruzarMaterial({ dados, log, mira, nomes });
writeFileSync(path.join(pasta, 'material-analise.md'), material);
if (op.material) {
  console.log(`Material cruzado gravado em ${path.join(pasta, 'material-analise.md')}`);
  process.exit(0);
}

// As regras vêm das mesmas fontes que o Claude usa, para as duas análises evoluírem juntas.
const regras = trecho(lerMd('CLAUDE.md'), '## Regras de análise');
const passos = trecho(lerMd('.claude/skills/analisar-partida/SKILL.md'), '## 5. Escolher os Achados', '## 7.');
if (!regras || !passos) fail('Não achei as regras em CLAUDE.md ("## Regras de análise") ou na skill ("## 5. Escolher os Achados").');

const prompt = `Você é o coach de Valorant do jogador. Fala português do Brasil, direto e honesto, como um coach que quer ver o aluno subir: aponta o erro sem rodeio, reconhece o acerto e sempre diz COMO corrigir.

${regras}

${passos}

${REGRAS_DO_MODELO}

${REGRAS_DOS_ACHADOS}

=== HISTÓRICO (calculado em código) ===
${catalogoParaPrompt(historico)}

=== perfil.md ===
${perfil}

=== conhecimento/principios.md ===
${principiosMd}

=== conhecimento/jogo/agentes.md (só ${dados.eu.agente}) ===
${secaoAgente || '(agente não encontrado)'}

=== MATERIAL DA PARTIDA ===
${material}`;

const ITEM = (prefixo) => ({
  type: 'object',
  properties: {
    id: { type: 'string', description: `id já registrado (${prefixo}1, ${prefixo}2...) se for o mesmo problema de fundo; senão "novo"` },
    nome: { type: 'string', description: 'nome curto e geral, sem números' },
    detalhe: { type: 'string', description: 'o que aconteceu nesta partida, com número quando houver' },
    principios: { type: 'array', items: { type: 'string' } },
  },
  required: ['id', 'nome', 'detalhe', 'principios'],
});
const SCHEMA = {
  type: 'object',
  properties: {
    relatorio: { type: 'string', description: 'Conteúdo completo do relatorio.md em Markdown' },
    foco: { type: 'string', description: 'O Foco do relatório, numa frase' },
    erros: { type: 'array', items: ITEM('E') },
    fortes: { type: 'array', items: ITEM('F') },
  },
  required: ['relatorio', 'foco', 'erros', 'fortes'],
};
const preferido = env('GEMINI_MODELO_ANALISE', 'gemini-3.8-flash');
const modelos = [preferido, ...listaModelos().filter((m) => m !== preferido)];
const timestamps = timestampsDasFontes(log, mira);

console.log(`Analisando ${dados.partida.mapa} · ${dados.eu.agente} · ${dados.partida.placar}...`);
let { dados: resposta, modelo, uso } = await gerarJSON({ contents: prompt, schema: SCHEMA, modelos });
let validacao = validarRelatorio(resposta.relatorio, { principiosMd, timestamps });

// Uma segunda chance quando o relatório cita id ou timestamp que não existe.
if (validacao.ids_inventados.length || validacao.timestamps_sem_base.length) {
  console.warn(`· O relatório citou coisas que não existem (ids: ${validacao.ids_inventados.join(', ') || '-'}; timestamps: ${validacao.timestamps_sem_base.join(', ') || '-'}). Pedindo correção...`);
  const correcao = `${prompt}

=== SUA RESPOSTA ANTERIOR (relatório) ===
${resposta.relatorio}

=== CORRIJA ===
Refaça a resposta inteira sem estes itens, que não existem nas fontes: ids de Princípio ${validacao.ids_inventados.join(', ') || '(nenhum)'}; timestamps ${validacao.timestamps_sem_base.join(', ') || '(nenhum)'}. Troque por um id ou timestamp que exista no material, ou tire a citação.`;
  ({ dados: resposta, modelo, uso } = await gerarJSON({ contents: correcao, schema: SCHEMA, modelos }));
  validacao = validarRelatorio(resposta.relatorio, { principiosMd, timestamps });
}

const secundario = existsSync(path.join(pasta, 'relatorio.md'));
const nomeRelatorio = secundario ? 'relatorio-gemini.md' : 'relatorio.md';
writeFileSync(path.join(pasta, nomeRelatorio), resposta.relatorio.trim() + '\n');

const achados = { analise: 'gemini', modelo, relatorio: nomeRelatorio, foco: resposta.foco, erros: resposta.erros, fortes: resposta.fortes };
const nomeAchados = secundario ? 'achados-gemini.json' : 'achados.json';
writeFileSync(path.join(pasta, nomeAchados), JSON.stringify(achados, null, 2) + '\n');

const arqRounds = path.join(pasta, 'rounds.md');
const roundsNovo = !existsSync(arqRounds);
if (roundsNovo) writeFileSync(arqRounds, roundsMd(dados, log));

console.log(`\nRelatório (${modelo}) gravado em ${path.join(pasta, nomeRelatorio)}`);
console.log(`Tokens: entrada ${uso?.promptTokenCount ?? '?'} · saída ${uso?.candidatesTokenCount ?? '?'} · raciocínio ${uso?.thoughtsTokenCount ?? '?'}`);
console.log(`Conferência: ${validacao.ids_usados} ids de Princípio (inexistentes: ${validacao.ids_inventados.join(', ') || 'nenhum'}) · ${validacao.timestamps_usados} timestamps (sem base: ${validacao.timestamps_sem_base.join(', ') || 'nenhum'})`);
console.log(roundsNovo ? `rounds.md gravado em ${arqRounds}` : 'rounds.md já existia: mantido.');

if (secundario && !op.perfil) {
  console.log(`Perfil NÃO atualizado: a pasta já tinha relatorio.md. Os achados desta análise estão em ${nomeAchados}; para registrá-los, rode de novo com --perfil.`);
} else {
  const h = registrarEAtualizar(pasta, achados);
  const p = h.partidas.find((x) => x.id === dados.partida.id);
  const novos = (tipo) => p[tipo].filter((x) => !historico.catalogo?.[tipo]?.[x.id]).length;
  console.log(`Histórico: ${h.partidas.length} partida(s). Nesta: ${p.erros.length} erros (${novos('erros')} novos) e ${p.fortes.length} pontos fortes (${novos('fortes')} novos). Perfil atualizado: ${ARQ_PERFIL}`);
}
