import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getContext } from './context.ts';
import { hasUsers } from './handlers/auth.ts';
import { findSessionUser, SESSION_COOKIE } from './lib/sessions.ts';

/** The signed-in user for a server component, or null. */
export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? await findSessionUser(getContext().db, token) : null;
}

/** Sends each visitor where they belong: sign-up (no owner yet), login, or the app. */
export async function requireSessionOrRedirect() {
  const user = await currentUser();
  if (user) return user;
  redirect((await hasUsers(getContext())) ? '/login' : '/signup');
}

/** For /login and /signup: logged-in users go home, and each page only opens when it applies. */
export async function redirectAwayFromAuth(kind: 'login' | 'signup') {
  if (await currentUser()) redirect('/');
  const setupRequired = !(await hasUsers(getContext()));
  if (kind === 'login' && setupRequired) redirect('/signup');
  if (kind === 'signup' && !setupRequired) redirect('/login');
}
