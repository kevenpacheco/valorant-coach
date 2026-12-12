import { createDb } from '../db/client.ts';
import { runMigrations } from '../db/migrate.ts';
import { config } from '../env.ts';

const { db, pool } = createDb(config.databaseUrl);
await runMigrations(db);
await pool.end();
console.log('Migrations applied.');
