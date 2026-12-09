import { count, eq, sql } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { userSettings, users } from '../db/schema.ts';
import { parseBody, sendError } from '../http.ts';
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from '../lib/password.ts';
import { createSession, deleteSession, SESSION_COOKIE, SESSION_DAYS } from '../lib/sessions.ts';

const credentials = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email()),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
});

const loginBody = z.object({ email: z.string().trim().toLowerCase(), password: z.string().max(200) });

const authLimit = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

// Same work whether or not the email exists, so timing does not reveal accounts.
let dummyHash: Promise<string> | undefined;

export async function authRoutes(app: FastifyInstance) {
  const { db } = app.ctx;

  const setSessionCookie = async (reply: FastifyReply, userId: string) => {
    const { token } = await createSession(db, userId);
    reply.setCookie(SESSION_COOKIE, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: app.ctx.secureCookies,
      maxAge: SESSION_DAYS * 86_400,
    });
  };

  const hasUsers = async () => {
    const [row] = await db.select({ n: count() }).from(users);
    return (row?.n ?? 0) > 0;
  };

  app.get('/state', async (request) => ({
    setupRequired: !(await hasUsers()),
    user: request.user,
  }));

  app.post('/signup', authLimit, async (request, reply) => {
    const body = parseBody(credentials, request.body, reply);
    if (!body) return;
    const passwordHash = await hashPassword(body.password);

    // Only the first user may sign up (they become the owner). The table lock
    // makes two simultaneous first sign-ups impossible.
    const created = await db.transaction(async (tx) => {
      await tx.execute(sql`LOCK TABLE ${users} IN EXCLUSIVE MODE`);
      const [row] = await tx.select({ n: count() }).from(users);
      if ((row?.n ?? 0) > 0) return null;
      const [user] = await tx
        .insert(users)
        .values({ email: body.email, passwordHash, role: 'owner' })
        .returning({ id: users.id, email: users.email, role: users.role });
      await tx.insert(userSettings).values({ userId: user!.id });
      return user!;
    });
    if (!created) return sendError(reply, 403, 'signup_closed');

    await setSessionCookie(reply, created.id);
    return reply.code(201).send({ user: created });
  });

  app.post('/login', authLimit, async (request, reply) => {
    const body = parseBody(loginBody, request.body, reply);
    if (!body) return;
    const [user] = await db.select().from(users).where(eq(users.email, body.email)).limit(1);
    if (!user) {
      dummyHash ??= hashPassword('not-a-real-password');
      await verifyPassword(await dummyHash, body.password);
      return sendError(reply, 401, 'invalid_credentials');
    }
    if (!(await verifyPassword(user.passwordHash, body.password))) {
      return sendError(reply, 401, 'invalid_credentials');
    }
    await setSessionCookie(reply, user.id);
    return { user: { id: user.id, email: user.email, role: user.role } };
  });

  app.post('/logout', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) await deleteSession(db, token);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return reply.code(204).send();
  });
}
