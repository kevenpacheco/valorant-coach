import type { AppContext } from './context.ts';
import { readCookie, sendError } from './http.ts';
import { findSessionUser, SESSION_COOKIE } from './lib/sessions.ts';

export interface SessionUser {
  id: string;
  email: string;
  role: 'owner' | 'member';
}

/** The user behind the request's session cookie, or null. */
export async function getUser(request: Request, ctx: AppContext): Promise<SessionUser | null> {
  const token = readCookie(request, SESSION_COOKIE);
  return token ? await findSessionUser(ctx.db, token) : null;
}

/** The user, or the 401 response to send back. */
export async function requireUser(request: Request, ctx: AppContext): Promise<SessionUser | Response> {
  return (await getUser(request, ctx)) ?? sendError(401, 'unauthenticated');
}
