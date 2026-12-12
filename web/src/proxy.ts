import { NextResponse, type NextRequest } from 'next/server';
import { getContext } from '@/server/context';
import { hasUsers } from '@/server/handlers/auth';
import { findSessionUser, SESSION_COOKIE } from '@/server/lib/sessions';

// Só páginas: as rotas /api respondem 401 por conta própria.
export const config = { matcher: ['/((?!api/|_next/|logo\\.svg).*)'] };

const AUTH_PATHS = new Set(['/login', '/signup']);

/**
 * Decide para onde cada visitante vai, antes de a página renderizar:
 * - telas do app: sem sessão válida, cadastro (ainda não há dono) ou login;
 * - /login e /signup: logado vai para o início, e cada um só abre quando se aplica.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ctx = getContext();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const loggedIn = Boolean(token && (await findSessionUser(ctx.db, token)));
  const go = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (AUTH_PATHS.has(pathname)) {
    if (loggedIn) return go('/');
    const setupRequired = !(await hasUsers(ctx));
    if (pathname === '/login' && setupRequired) return go('/signup');
    if (pathname === '/signup' && !setupRequired) return go('/login');
    return NextResponse.next();
  }

  if (loggedIn) return NextResponse.next();
  return go((await hasUsers(ctx)) ? '/login' : '/signup');
}
