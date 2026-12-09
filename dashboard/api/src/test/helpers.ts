import { sql } from 'drizzle-orm';
import { buildApp } from '../app.ts';
import { createDb } from '../db/client.ts';
import { runMigrations } from '../db/migrate.ts';
import { generateSecretKey, parseSecretKey } from '../lib/crypto.ts';

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://coach:coach@127.0.0.1:5433/coach_test';

export async function setupTestApp() {
  const { db, pool } = createDb(TEST_DATABASE_URL);
  await runMigrations(db);
  const secretKey = parseSecretKey(generateSecretKey());
  const app = await buildApp({ db, secretKey, recordingsFolder: 'C:/does-not-exist', secureCookies: false });

  return {
    app,
    db,
    secretKey,
    reset: () => db.execute(sql`TRUNCATE users CASCADE`),
    close: async () => {
      await app.close();
      await pool.end();
    },
  };
}

/** The session cookie from a response, ready to send back as a Cookie header. */
export function sessionCookie(response: { cookies: { name: string; value: string }[] }) {
  const cookie = response.cookies.find((c) => c.name === 'coach_session');
  if (!cookie) throw new Error('No session cookie in response.');
  return `coach_session=${cookie.value}`;
}
