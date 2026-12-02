import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Erros saem como uma linha legível; DEBUG=1 mostra o stack completo.
if (!process.env.DEBUG && !process.argv.includes('--test')) {
  const mostrar = (e) => {
    console.error(`\n✖ ${e?.message ?? e}`);
    process.exit(1);
  };
  process.on('uncaughtException', mostrar);
  process.on('unhandledRejection', mostrar);
}

const arquivoEnv = path.join(RAIZ, '.env');
if (existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

/** Lê uma variável do .env; sem valor padrão, falha com mensagem clara. */
export function env(nome, padrao) {
  const valor = process.env[nome];
  if (valor === undefined || valor.trim() === '') {
    if (padrao !== undefined) return padrao;
    throw new Error(`Faltou ${nome} no arquivo .env (veja docs/setup.md).`);
  }
  return valor.trim();
}

export const caminho = (...partes) => path.join(RAIZ, ...partes);

export function garantirPasta(pasta) {
  mkdirSync(pasta, { recursive: true });
  return pasta;
}

export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** Converte "MM:SS" ou "H:MM:SS" em segundos. Retorna null se inválido. */
export function lerTimestamp(ts) {
  if (ts === null || ts === undefined) return null;
  if (typeof ts === 'number') return ts;
  const partes = String(ts).trim().split(':').map(Number);
  if (partes.length < 2 || partes.length > 3 || partes.some((n) => !Number.isFinite(n))) return null;
  return partes.reduce((acc, n) => acc * 60 + n, 0);
}

/** Converte segundos em "MM:SS" (ou "H:MM:SS" acima de 1h). */
export function formatarTimestamp(segundos) {
  if (segundos === null || segundos === undefined || !Number.isFinite(segundos)) return null;
  const s = Math.max(0, Math.round(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${seg}` : `${String(m).padStart(2, '0')}:${seg}`;
}

export function fail(msg) {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
}
