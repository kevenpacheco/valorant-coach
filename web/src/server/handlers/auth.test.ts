import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sessions } from '../db/schema.ts';
import { sessionCookie, setupTestApp } from '../test/helpers.ts';

let t: Awaited<ReturnType<typeof setupTestApp>>;
beforeAll(async () => (t = await setupTestApp()));
beforeEach(() => t.reset());
afterAll(() => t.close());

const signup = (email = 'owner@example.com', password = 'senha-forte-123') =>
  t.app.inject({ method: 'POST', url: '/api/auth/signup', payload: { email, password } });

describe('auth', () => {
  it('asks for setup while there are no users', async () => {
    const r = await t.app.inject({ method: 'GET', url: '/api/auth/state' });
    expect(r.json()).toEqual({ setupRequired: true, user: null });
  });

  it('makes the first sign-up the owner and logs them in', async () => {
    const r = await signup('Owner@Example.com ');
    expect(r.statusCode).toBe(201);
    expect(r.json().user).toMatchObject({ email: 'owner@example.com', role: 'owner' });

    const state = await t.app.inject({ method: 'GET', url: '/api/auth/state', headers: { cookie: sessionCookie(r) } });
    expect(state.json()).toMatchObject({ setupRequired: false, user: { email: 'owner@example.com' } });
  });

  it('closes sign-up after the first user', async () => {
    await signup();
    const r = await signup('second@example.com');
    expect(r.statusCode).toBe(403);
    expect(r.json()).toEqual({ error: { code: 'signup_closed' } });
  });

  it('lets only one of two simultaneous first sign-ups through', async () => {
    const results = await Promise.all([signup('a@example.com'), signup('b@example.com')]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([201, 403]);
  });

  it('rejects an invalid email or a short password', async () => {
    expect((await signup('not-an-email')).statusCode).toBe(400);
    expect((await signup('ok@example.com', 'short')).statusCode).toBe(400);
  });

  it('logs in with the right password and not with a wrong one', async () => {
    await signup();
    const wrong = await t.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'owner@example.com', password: 'errada-123' },
    });
    expect(wrong.statusCode).toBe(401);
    expect(wrong.json()).toEqual({ error: { code: 'invalid_credentials' } });

    const unknown = await t.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'nobody@example.com', password: 'senha-forte-123' },
    });
    expect(unknown.json()).toEqual({ error: { code: 'invalid_credentials' } });

    const ok = await t.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'OWNER@example.com', password: 'senha-forte-123' },
    });
    expect(ok.statusCode).toBe(200);
    expect(sessionCookie(ok)).toMatch(/^coach_session=/);
  });

  it('stores only a hash of the session token', async () => {
    const r = await signup();
    const token = sessionCookie(r).split('=')[1];
    const rows = await t.db.select().from(sessions);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).not.toBe(token);
  });

  it('ends the session on logout', async () => {
    const cookie = sessionCookie(await signup());
    const out = await t.app.inject({ method: 'POST', url: '/api/auth/logout', headers: { cookie } });
    expect(out.statusCode).toBe(204);
    const state = await t.app.inject({ method: 'GET', url: '/api/auth/state', headers: { cookie } });
    expect(state.json().user).toBeNull();
  });
});

describe('rate limit', () => {
  it('answers 429 after 10 login attempts in a minute', async () => {
    const attempt = () =>
      t.app.inject({ method: 'POST', url: '/api/auth/login', payload: { email: 'x@example.com', password: 'qualquer-123' } });
    for (let i = 0; i < 10; i++) expect((await attempt()).statusCode).toBe(401);
    const limited = await attempt();
    expect(limited.statusCode).toBe(429);
    expect(limited.json()).toEqual({ error: { code: 'rate_limited' } });
  });
});
