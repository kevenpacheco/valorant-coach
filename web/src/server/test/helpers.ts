import { sql } from 'drizzle-orm';
import { createContext } from '../context.ts';
import { createDb } from '../db/client.ts';
import { runMigrations } from '../db/migrate.ts';
import { generateSecretKey, parseSecretKey } from '../lib/crypto.ts';
import { resetRateLimits } from '../rate-limit.ts';

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://coach:coach@127.0.0.1:5433/coach_test';

type RouteModule = Record<string, (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>>;

// The real Route Handler files, so the tests cover the same code Next.js serves.
const ROUTES: { pattern: RegExp; params: string[]; load: () => Promise<RouteModule> }[] = [
  { pattern: /^\/api\/auth\/state$/, params: [], load: () => import('../../app/api/auth/state/route.ts') as never },
  { pattern: /^\/api\/auth\/signup$/, params: [], load: () => import('../../app/api/auth/signup/route.ts') as never },
  { pattern: /^\/api\/auth\/login$/, params: [], load: () => import('../../app/api/auth/login/route.ts') as never },
  { pattern: /^\/api\/auth\/logout$/, params: [], load: () => import('../../app/api/auth/logout/route.ts') as never },
  { pattern: /^\/api\/settings$/, params: [], load: () => import('../../app/api/settings/route.ts') as never },
  { pattern: /^\/api\/settings\/riot-account$/, params: [], load: () => import('../../app/api/settings/riot-account/route.ts') as never },
  { pattern: /^\/api\/settings\/gemini-models$/, params: [], load: () => import('../../app/api/settings/gemini-models/route.ts') as never },
  { pattern: /^\/api\/settings\/api-keys\/([^/]+)$/, params: ['provider'], load: () => import('../../app/api/settings/api-keys/[provider]/route.ts') as never },
  { pattern: /^\/api\/diagnostics$/, params: [], load: () => import('../../app/api/diagnostics/route.ts') as never },
  { pattern: /^\/api\/overview$/, params: [], load: () => import('../../app/api/overview/route.ts') as never },
  { pattern: /^\/api\/matches$/, params: [], load: () => import('../../app/api/matches/route.ts') as never },
  { pattern: /^\/api\/matches\/([^/]+)$/, params: ['matchId'], load: () => import('../../app/api/matches/[matchId]/route.ts') as never },
  { pattern: /^\/api\/profile$/, params: [], load: () => import('../../app/api/profile/route.ts') as never },
];

interface InjectOptions {
  method: string;
  url: string;
  headers?: Record<string, string>;
  payload?: unknown;
}

/** Calls a Route Handler like Fastify's `app.inject` did: same shape of result. */
async function inject({ method, url, headers = {}, payload }: InjectOptions) {
  const route = ROUTES.map((r) => ({ r, match: r.pattern.exec(url) })).find((x) => x.match);
  if (!route?.match) throw new Error(`No route for ${method} ${url}`);
  const handler = (await route.r.load())[method];
  if (!handler) throw new Error(`No ${method} handler for ${url}`);

  const request = new Request(`http://127.0.0.1:3000${url}`, {
    method,
    headers: payload === undefined ? headers : { 'content-type': 'application/json', ...headers },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const params = Object.fromEntries(route.r.params.map((name, i) => [name, route.match![i + 1]!]));
  const response = await handler(request, { params: Promise.resolve(params) });
  const text = await response.text();

  return {
    statusCode: response.status,
    body: text,
    json: () => JSON.parse(text),
    cookies: response.headers.getSetCookie().map((line) => {
      const [pair = ''] = line.split(';');
      const eq = pair.indexOf('=');
      return { name: pair.slice(0, eq), value: decodeURIComponent(pair.slice(eq + 1)) };
    }),
  };
}

export async function setupTestApp() {
  const { db, pool } = createDb(TEST_DATABASE_URL);
  await runMigrations(db);
  const secretKey = parseSecretKey(generateSecretKey());
  // The Route Handlers read their context from globalThis, like in the running app.
  const ctx = createContext({ db, secretKey, recordingsFolder: 'C:/does-not-exist', secureCookies: false });
  (globalThis as { __coachContext?: unknown }).__coachContext = ctx;

  return {
    app: { inject },
    db,
    secretKey,
    reset: async () => {
      resetRateLimits();
      await db.execute(sql`TRUNCATE users CASCADE`);
    },
    close: async () => {
      delete (globalThis as { __coachContext?: unknown }).__coachContext;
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
