import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Project root (where .env, partidas/ and conhecimento/ live). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

const envFile = path.join(ROOT, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

function read(name: string, fallback?: string): string {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing ${name} in .env (see .env.example).`);
}

export const config = {
  get databaseUrl() {
    return read('DATABASE_URL', 'postgres://coach:coach@127.0.0.1:5433/coach');
  },
  /** 32 bytes in base64, used to encrypt API keys at rest. */
  get secretKey() {
    return read('DASHBOARD_SECRET_KEY');
  },
  get port() {
    return Number(read('DASHBOARD_API_PORT', '3001'));
  },
  get recordingsFolder() {
    return read('PASTA_GRAVACOES', path.join(ROOT, 'gravacoes'));
  },
  get isProduction() {
    return process.env.NODE_ENV === 'production';
  },
};
