// Leitura e gravação de historico.json e perfil.md (a lógica pura fica em historico.mjs).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { caminho, RAIZ } from './config.mjs';
import { aplicarSecoes, HISTORICO_VAZIO, registrarPartida, secoesDoPerfil } from './historico.mjs';

export const ARQ_HISTORICO = caminho('historico.json');
export const ARQ_PERFIL = caminho('perfil.md');

export const lerHistorico = () => (existsSync(ARQ_HISTORICO) ? JSON.parse(readFileSync(ARQ_HISTORICO, 'utf8')) : HISTORICO_VAZIO());

/** Ids de Princípio que existem na Base de Conhecimento. */
export const idsDosPrincipios = () => new Set(readFileSync(caminho('conhecimento/principios.md'), 'utf8').match(/\b[A-Z]{2,5}-\d{2}\b/g) ?? []);

/** Regenera as seções do perfil.md a partir do histórico, preservando as demais. */
export function regenerarPerfil(historico = lerHistorico()) {
  const atual = existsSync(ARQ_PERFIL) ? readFileSync(ARQ_PERFIL, 'utf8') : '';
  writeFileSync(ARQ_PERFIL, aplicarSecoes(atual, secoesDoPerfil(historico)));
}

/** Registra a partida da pasta (dados.json + achados) no histórico e regenera o perfil. */
export function registrarEAtualizar(pasta, achados) {
  const dados = JSON.parse(readFileSync(path.join(pasta, 'dados.json'), 'utf8'));
  const relativa = path.relative(RAIZ, pasta).split(path.sep).join('/');
  const historico = registrarPartida(lerHistorico(), { dados, achados, pasta: relativa, idsValidos: idsDosPrincipios() });
  writeFileSync(ARQ_HISTORICO, JSON.stringify(historico, null, 2) + '\n');
  regenerarPerfil(historico);
  return historico;
}
