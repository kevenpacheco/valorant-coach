import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { matches, riotAccounts, users } from '../db/schema.ts';
import { createSession } from '../lib/sessions.ts';
import { SYNC_TTL_MS } from '../lib/riot-sync.ts';
import { sessionCookie, setupTestApp } from '../test/helpers.ts';
import { syntheticMatch } from '../test/match-fixture.ts';

let t: Awaited<ReturnType<typeof setupTestApp>>;
let cookie: string;
let userId: string;

/** O que a HenrikDev simulada responde: uma lista de Partidas ou um status de erro. */
let henrik: ReturnType<typeof syntheticMatch>[] | number;
let requested: string[];

beforeAll(async () => (t = await setupTestApp()));
afterAll(() => t.close());

beforeEach(async () => {
  await t.reset();
  henrik = [syntheticMatch('m-1', '2026-11-27T21:00:00Z')];
  requested = [];
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (input: string) => {
    requested.push(input);
    if (typeof henrik === 'number') return Response.json({ errors: [{ message: 'falhou' }] }, { status: henrik });
    if (input.includes('/account/')) return Response.json({ data: { puuid: 'eu', name: 'Keven', tag: 'BR1' } });
    if (input.includes('/mmr/')) return Response.json({ data: { current: { tier: { id: 15, name: 'Platinum 1' }, rr: 47 } } });
    return Response.json({ data: henrik });
  });
  const r = await t.app.inject({ method: 'POST', url: '/api/auth/signup', payload: { email: 'owner@example.com', password: 'senha-forte-123' } });
  cookie = sessionCookie(r);
  userId = r.json().user.id;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const get = (url: string) => t.app.inject({ method: 'GET', url: `/api${url}`, headers: { cookie } });
const put = (url: string, payload: object) => t.app.inject({ method: 'PUT', url: `/api/settings${url}`, headers: { cookie }, payload });
const saveAccount = (name = 'Keven') => put('/riot-account', { name, tag: 'BR1', region: 'br', platform: 'pc' });

async function configure() {
  await saveAccount();
  await put('/api-keys/henrik', { value: 'HDEV-12345678' });
}

/** Faz a última sincronização parecer antiga. */
const expire = () =>
  t.db.update(riotAccounts).set({ matchesSyncedAt: new Date(Date.now() - SYNC_TTL_MS - 1000) }).where(eq(riotAccounts.userId, userId));

describe('matches', () => {
  it('requires a session on every route', async () => {
    for (const url of ['/overview', '/matches', '/matches/m-1', '/profile']) {
      expect((await t.app.inject({ method: 'GET', url: `/api${url}` })).statusCode).toBe(401);
    }
  });

  it('says what is missing before it can fetch anything', async () => {
    let r = await get('/matches');
    expect([r.statusCode, r.json().error.code]).toEqual([409, 'riot_account_missing']);
    await saveAccount();
    r = await get('/overview');
    expect([r.statusCode, r.json().error.code]).toEqual([409, 'henrik_missing_key']);
    expect(requested).toEqual([]);
  });

  it('brings the competitive matches from HenrikDev with the player numbers', async () => {
    await configure();
    const r = await get('/matches');
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual([
      {
        id: 'm-1',
        startedAt: '2026-11-27T21:00:00Z',
        map: 'Ascent',
        agent: 'Omen',
        mode: 'competitive',
        rankTier: 15,
        roundsWon: 1,
        roundsLost: 1,
        kills: 2,
        deaths: 1,
        assists: 0,
        acs: 250,
        hsPercent: 25,
        isolatedDeaths: 1,
        tradedDeaths: 1,
      },
    ]);
    expect(requested.some((url) => url.includes('/v4/matches/br/pc/Keven/BR1?mode=competitive&size=10'))).toBe(true);
  });

  it('shows the rounds and the deaths on the match page', async () => {
    await configure();
    await get('/matches');
    const r = await get('/matches/m-1');
    expect(r.json()).toMatchObject({
      adr: 150,
      firstHalfSide: 'defense',
      rounds: [
        { number: 1, won: false },
        { number: 2, won: true },
      ],
      roundDeaths: [{ round: 1, time: '0:30', killerAgent: 'Jett', weapon: 'Vandal', distance: 10, traded: true, nearestAllyDistance: 30 }],
    });
    expect((await get('/matches/outra')).statusCode).toBe(404);
  });

  it('fills the overview and the profile, leaving the analysis parts empty', async () => {
    await configure();
    const overview = (await get('/overview')).json();
    expect(overview).toMatchObject({
      riotAccount: { name: 'Keven', tag: 'BR1', rank: { tier: 15, name: 'Platinum 1', rr: 47 } },
      runningAnalysis: null,
      focus: null,
      topMistake: null,
    });
    expect(overview.recentMatches).toHaveLength(1);

    const profile = (await get('/profile')).json();
    expect(profile).toMatchObject({ focus: null, findings: [], focusHistory: [] });
    expect(profile.matches[0]).toMatchObject({ id: 'm-1', tradedDeaths: 1 });
  });

  it('only asks HenrikDev again after a while, and keeps the older matches', async () => {
    await configure();
    await get('/matches');
    const calls = requested.length;
    await get('/matches');
    expect(requested.length).toBe(calls);

    henrik = [syntheticMatch('m-2', '2026-11-28T21:00:00Z'), syntheticMatch('m-1', '2026-11-27T21:00:00Z')];
    await expire();
    const ids = (await get('/matches')).json().map((match: { id: string }) => match.id);
    expect(ids).toEqual(['m-2', 'm-1']);
  });

  it('serves what is saved when HenrikDev fails', async () => {
    await configure();
    await get('/matches');
    henrik = 500;
    await expire();
    const r = await get('/matches');
    expect(r.statusCode).toBe(200);
    expect(r.json()).toHaveLength(1);
    const calls = requested.length;
    await get('/matches');
    expect(requested.length).toBe(calls);
  });

  it.each([
    [401, 409, 'henrik_invalid_key'],
    [404, 409, 'riot_account_not_found'],
    [500, 502, 'henrik_error'],
  ])('reports a HenrikDev %i when there is nothing saved', async (status, expected, code) => {
    await configure();
    henrik = status;
    const r = await get('/matches');
    expect([r.statusCode, r.json().error.code]).toEqual([expected, code]);
  });

  it('keeps each user to their own matches', async () => {
    await configure();
    await get('/matches');
    // O cadastro fecha depois do dono, então o segundo Usuário entra direto no banco.
    const [other] = await t.db.insert(users).values({ email: 'other@example.com', passwordHash: 'x' }).returning();
    const { token } = await createSession(t.db, other!.id);
    const r = await t.app.inject({ method: 'GET', url: '/api/matches/m-1', headers: { cookie: `coach_session=${token}` } });
    expect(r.statusCode).toBe(404);
  });

  it('forgets the matches when the Riot ID changes', async () => {
    await configure();
    await get('/matches');
    await saveAccount('Outro');
    expect(await t.db.select().from(matches)).toEqual([]);
  });
});
