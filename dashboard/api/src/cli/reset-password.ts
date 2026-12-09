// Redefine a senha de um Usuário (na fase 1 não há envio de e-mail).
// Uso (na raiz do projeto): npx tsx dashboard/api/src/cli/reset-password.ts <email>
import { createInterface } from 'node:readline/promises';
import { eq } from 'drizzle-orm';
import { createDb } from '../db/client.ts';
import { users } from '../db/schema.ts';
import { config } from '../env.ts';
import { hashPassword, MIN_PASSWORD_LENGTH } from '../lib/password.ts';
import { deleteUserSessions } from '../lib/sessions.ts';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Uso: npx tsx dashboard/api/src/cli/reset-password.ts <email>');
  process.exit(1);
}

const { db, pool } = createDb(config.databaseUrl);
try {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) throw new Error(`Nenhum usuário com o e-mail ${email}.`);

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question(`Nova senha (mínimo ${MIN_PASSWORD_LENGTH} caracteres): `);
  rl.close();
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error('Senha curta demais.');

  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, user.id));
  await deleteUserSessions(db, user.id);
  console.log('Senha redefinida. As sessões abertas foram encerradas.');
} catch (e) {
  console.error(`✖ ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
