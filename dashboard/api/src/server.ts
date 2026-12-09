import { buildApp } from './app.ts';
import { createDb } from './db/client.ts';
import { runMigrations } from './db/migrate.ts';
import { config } from './env.ts';
import { parseSecretKey } from './lib/crypto.ts';

const { db } = createDb(config.databaseUrl);
await runMigrations(db);

const app = await buildApp({
  db,
  secretKey: parseSecretKey(config.secretKey),
  recordingsFolder: config.recordingsFolder,
  secureCookies: config.isProduction,
  logger: true,
});

// Local only: never exposed outside this machine in phase 1.
await app.listen({ host: '127.0.0.1', port: config.port });
