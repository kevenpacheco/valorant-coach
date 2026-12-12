import { count, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getUser } from '../auth.ts';
import type { AppContext } from '../context.ts';
import { userSettings, users } from '../db/schema.ts';
import { clearCookieHeader, json, noContent, parseBody, readCookie, sendError, sessionCookieHeader } from '../http.ts';
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from '../lib/password.ts';
import { createSession, deleteSession, SESSION_COOKIE, SESSION_DAYS } from '../lib/sessions.ts';
import { isRateLimited, type RateLimit } from '../rate-limit.ts';

const credentials = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email()),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(200),
});

const loginBody = z.object({ email: z.string().trim().toLowerCase(), password: z.string().max(200) });

const authLimit: RateLimit = { max: 10, windowMs: 60_000 };

// Same work whether or not the email exists, so timing does not reveal accounts.
let dummyHash: Promise<string> | undefined;

async function sessionCookieFor(ctx: AppContext, userId: string) {
  const { token } = await createSession(ctx.db, userId);
  return sessionCookieHeader(SESSION_COOKIE, token, { maxAge: SESSION_DAYS * 86_400, secure: ctx.secureCookies });
}

export async function hasUsers(ctx: AppContext) {
  const [row] = await ctx.db.select({ n: count() }).from(users);
  return (row?.n ?? 0) > 0;
}

export async function getState(request: Request, ctx: AppContext) {
  return json({ setupRequired: !(await hasUsers(ctx)), user: await getUser(request, ctx) });
}

export async function signup(request: Request, ctx: AppContext) {
  if (isRateLimited(request, 'auth:signup', authLimit)) return sendError(429, 'rate_limited');
  const body = await parseBody(credentials, request);
  if (body instanceof Response) return body;
  const passwordHash = await hashPassword(body.password);

  // Only the first user may sign up (they become the owner). The table lock
  // makes two simultaneous first sign-ups impossible.
  const created = await ctx.db.transaction(async (tx) => {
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
  if (!created) return sendError(403, 'signup_closed');

  return json({ user: created }, 201, { 'Set-Cookie': await sessionCookieFor(ctx, created.id) });
}

export async function login(request: Request, ctx: AppContext) {
  if (isRateLimited(request, 'auth:login', authLimit)) return sendError(429, 'rate_limited');
  const body = await parseBody(loginBody, request);
  if (body instanceof Response) return body;
  const [user] = await ctx.db.select().from(users).where(eq(users.email, body.email)).limit(1);
  if (!user) {
    dummyHash ??= hashPassword('not-a-real-password');
    await verifyPassword(await dummyHash, body.password);
    return sendError(401, 'invalid_credentials');
  }
  if (!(await verifyPassword(user.passwordHash, body.password))) {
    return sendError(401, 'invalid_credentials');
  }
  return json({ user: { id: user.id, email: user.email, role: user.role } }, 200, {
    'Set-Cookie': await sessionCookieFor(ctx, user.id),
  });
}

export async function logout(request: Request, ctx: AppContext) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token) await deleteSession(ctx.db, token);
  const response = noContent();
  response.headers.set('Set-Cookie', clearCookieHeader(SESSION_COOKIE));
  return response;
}
