import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { WEB_DIR } from '../env.ts';
import type { Db } from './client.ts';

export const MIGRATIONS = path.join(WEB_DIR, 'drizzle');

export async function runMigrations(db: Db) {
  await migrate(db, { migrationsFolder: MIGRATIONS });
}
