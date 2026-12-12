import 'server-only';
import { cookies } from 'next/headers';
import { getContext } from './context.ts';
import { findSessionUser, SESSION_COOKIE } from './lib/sessions.ts';

/** The signed-in user for a server component, or null. Pages are gated by src/proxy.ts. */
export async function currentUserFromCookies() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? await findSessionUser(getContext().db, token) : null;
}
