import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { userApiKeys } from '../db/schema.ts';
import { readApiKey } from '../lib/api-keys.ts';
import { sessionCookie, setupTestApp } from '../test/helpers.ts';

let t: Awaited<ReturnType<typeof setupTestApp>>;
let cookie: string;
let userId: string;

beforeAll(async () => (t = await setupTestApp()));
beforeEach(async () => {
  await t.reset();
  const r = await t.app.inject({
    method: 'POST',
    url: '/api/auth/signup',
    payload: { email: 'owner@example.com', password: 'senha-forte-123' },
  });
  cookie = sessionCookie(r);
  userId = r.json().user.id;
});
afterAll(() => t.close());

const call = (method: 'GET' | 'PUT' | 'DELETE', url: string, payload?: object) =>
  t.app.inject({ method, url: `/api/settings${url}`, headers: { cookie }, payload });

describe('settings', () => {
  it('requires a session', async () => {
    const r = await t.app.inject({ method: 'GET', url: '/api/settings' });
    expect(r.statusCode).toBe(401);
  });

  it('starts empty with the default Gemini models', async () => {
    const r = await call('GET', '');
    expect(r.json()).toMatchObject({
      riotAccount: null,
      apiKeys: { gemini: { configured: false }, henrik: { configured: false } },
      geminiModels: ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'],
    });
  });

  it('saves the Riot account, accepting a tag typed with #', async () => {
    expect((await call('PUT', '/riot-account', { name: 'Keven', tag: '#BR1', region: 'br', platform: 'pc' })).statusCode).toBe(204);
    expect((await call('GET', '')).json().riotAccount).toMatchObject({ name: 'Keven', tag: 'BR1', verified: false, rank: null });
  });

  it('rejects an unknown region', async () => {
    const r = await call('PUT', '/riot-account', { name: 'Keven', tag: 'BR1', region: 'mars', platform: 'pc' });
    expect(r.statusCode).toBe(400);
  });

  it('stores API keys encrypted and only ever returns the last 4 characters', async () => {
    const secret = 'AIzaSy-super-secret-9876';
    expect((await call('PUT', '/api-keys/gemini', { value: secret })).statusCode).toBe(204);

    const body = (await call('GET', '')).body;
    expect(body).not.toContain(secret);
    expect(JSON.parse(body).apiKeys.gemini).toMatchObject({ configured: true, last4: '9876' });

    const [row] = await t.db.select().from(userApiKeys);
    expect(row!.encryptedValue).not.toContain(secret);
    expect(await readApiKey(t.db, t.secretKey, userId, 'gemini')).toBe(secret);
  });

  it('removes an API key', async () => {
    await call('PUT', '/api-keys/henrik', { value: 'HDEV-12345678' });
    await call('DELETE', '/api-keys/henrik');
    expect((await call('GET', '')).json().apiKeys.henrik).toEqual({ configured: false });
  });

  it('rejects an unknown provider', async () => {
    expect((await call('PUT', '/api-keys/openai', { value: 'whatever-123' })).statusCode).toBe(404);
  });

  it('saves the Gemini models in order without duplicates', async () => {
    await call('PUT', '/gemini-models', { models: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.8-flash'] });
    expect((await call('GET', '')).json().geminiModels).toEqual(['gemini-3.8-flash', 'gemini-3.6-flash']);
  });

  it('refuses an empty model list', async () => {
    expect((await call('PUT', '/gemini-models', { models: [] })).statusCode).toBe(400);
  });
});
