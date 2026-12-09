import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { apiKeyProviders, riotAccounts, userApiKeys, userSettings } from '../db/schema.ts';
import { parseBody, sendError } from '../http.ts';
import { encrypt } from '../lib/crypto.ts';

export const regions = ['br', 'latam', 'na', 'eu', 'ap', 'kr'] as const;
export const platforms = ['pc', 'console'] as const;

const riotAccountBody = z.object({
  name: z.string().trim().min(1).max(32),
  tag: z
    .string()
    .trim()
    .transform((t) => t.replace(/^#/, ''))
    .pipe(z.string().min(1).max(8)),
  region: z.enum(regions),
  platform: z.enum(platforms),
});

const apiKeyBody = z.object({ value: z.string().trim().min(8).max(500) });
const providerParams = z.object({ provider: z.enum(apiKeyProviders) });
const geminiModelsBody = z.object({
  models: z
    .array(z.string().trim().regex(/^[a-z0-9.-]+$/))
    .min(1)
    .max(10),
});

export async function settingsRoutes(app: FastifyInstance) {
  const { db, secretKey, recordingsFolder } = app.ctx;
  app.addHook('preHandler', app.requireUser);

  app.get('/', async (request) => {
    const userId = request.user!.id;
    const [account] = await db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
    const keys = await db
      .select({ provider: userApiKeys.provider, last4: userApiKeys.last4, updatedAt: userApiKeys.updatedAt })
      .from(userApiKeys)
      .where(eq(userApiKeys.userId, userId));
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));

    return {
      riotAccount: account
        ? {
            name: account.name,
            tag: account.tag,
            region: account.region,
            platform: account.platform,
            verified: account.puuid !== null,
            rank: account.rankName
              ? { tier: account.rankTier, name: account.rankName, rr: account.rankRr, checkedAt: account.rankCheckedAt }
              : null,
          }
        : null,
      // Keys are write-only: only the last 4 characters ever leave the server.
      apiKeys: Object.fromEntries(
        apiKeyProviders.map((p) => {
          const key = keys.find((k) => k.provider === p);
          return [p, key ? { configured: true, last4: key.last4, updatedAt: key.updatedAt } : { configured: false }];
        }),
      ),
      geminiModels: settings?.geminiModels ?? [],
      recordingsFolder,
    };
  });

  app.put('/riot-account', async (request, reply) => {
    const body = parseBody(riotAccountBody, request.body, reply);
    if (!body) return;
    const userId = request.user!.id;
    const [current] = await db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
    const sameIdentity =
      current &&
      current.name.toLowerCase() === body.name.toLowerCase() &&
      current.tag.toLowerCase() === body.tag.toLowerCase() &&
      current.region === body.region;
    // A different Riot ID is another player: forget what was verified for the old one.
    const reset = sameIdentity ? {} : { puuid: null, rankTier: null, rankName: null, rankRr: null, rankCheckedAt: null };

    await db
      .insert(riotAccounts)
      .values({ userId, ...body })
      .onConflictDoUpdate({ target: riotAccounts.userId, set: { ...body, ...reset } });
    return reply.code(204).send();
  });

  app.put('/api-keys/:provider', async (request, reply) => {
    const params = providerParams.safeParse(request.params);
    if (!params.success) return sendError(reply, 404, 'unknown_provider');
    const body = parseBody(apiKeyBody, request.body, reply);
    if (!body) return;
    const values = {
      userId: request.user!.id,
      provider: params.data.provider,
      encryptedValue: encrypt(body.value, secretKey),
      last4: body.value.slice(-4),
    };
    await db
      .insert(userApiKeys)
      .values(values)
      .onConflictDoUpdate({
        target: [userApiKeys.userId, userApiKeys.provider],
        set: { encryptedValue: values.encryptedValue, last4: values.last4 },
      });
    return reply.code(204).send();
  });

  app.delete('/api-keys/:provider', async (request, reply) => {
    const params = providerParams.safeParse(request.params);
    if (!params.success) return sendError(reply, 404, 'unknown_provider');
    await db
      .delete(userApiKeys)
      .where(and(eq(userApiKeys.userId, request.user!.id), eq(userApiKeys.provider, params.data.provider)));
    return reply.code(204).send();
  });

  app.put('/gemini-models', async (request, reply) => {
    const body = parseBody(geminiModelsBody, request.body, reply);
    if (!body) return;
    const models = [...new Set(body.models)];
    await db
      .insert(userSettings)
      .values({ userId: request.user!.id, geminiModels: models })
      .onConflictDoUpdate({ target: userSettings.userId, set: { geminiModels: models } });
    return reply.code(204).send();
  });
}
