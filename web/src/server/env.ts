import { existsSync } from 'node:fs';
import path from 'node:path';

/** Project root (where .env, partidas/ and conhecimento/ live): the folder above `web/`. */
function findRoot() {
  let dir = process.cwd();
  for (let i = 0; i < 5; i++) {
    if (existsSync(path.join(dir, 'conhecimento'))) return dir;
    dir = path.dirname(dir);
  }
  return path.resolve(process.cwd(), '..');
}
export const ROOT = findRoot();
/** The Next.js app folder. */
export const WEB_DIR = path.join(/*turbopackIgnore: true*/ ROOT, 'web');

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
  get recordingsFolder() {
    return read('PASTA_GRAVACOES', path.join(ROOT, 'gravacoes'));
  },
  get isProduction() {
    return process.env.NODE_ENV === 'production';
  },
};
