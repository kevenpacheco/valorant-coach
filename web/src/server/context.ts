import path from 'node:path';
import { createDb, type Db } from './db/client.ts';
import { config, ROOT } from './env.ts';
import { parseSecretKey } from './lib/crypto.ts';

/** What every handler needs; the old Fastify `app.ctx`. */
export interface AppContext {
  db: Db;
  secretKey: Buffer;
  recordingsFolder: string;
  secureCookies: boolean;
}

export function createContext(overrides: Partial<AppContext> = {}): AppContext {
  return {
    db: overrides.db ?? createDb(config.databaseUrl).db,
    secretKey: overrides.secretKey ?? parseSecretKey(config.secretKey),
    recordingsFolder: overrides.recordingsFolder ?? config.recordingsFolder ?? path.join(ROOT, 'gravacoes'),
    secureCookies: overrides.secureCookies ?? config.isProduction,
  };
}

// Kept on globalThis so the dev server's hot reload does not open a new connection pool each time.
const store = globalThis as typeof globalThis & { __coachContext?: AppContext };

export function getContext(): AppContext {
  return (store.__coachContext ??= createContext());
}
