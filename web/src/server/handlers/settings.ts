import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireUser } from '../auth.ts';
import type { AppContext } from '../context.ts';
import { apiKeyProviders, matches, riotAccounts, userApiKeys, userSettings } from '../db/schema.ts';
import { json, noContent, parseBody, sendError } from '../http.ts';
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
const providerParam = z.enum(apiKeyProviders);
const geminiModelsBody = z.object({
  models: z
    .array(z.string().trim().regex(/^[a-z0-9.-]+$/))
    .min(1)
    .max(10),
});

export async function getSettings(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const { db, recordingsFolder } = ctx;
  const userId = user.id;

  const [account] = await db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
  const keys = await db
    .select({ provider: userApiKeys.provider, last4: userApiKeys.last4, updatedAt: userApiKeys.updatedAt })
    .from(userApiKeys)
    .where(eq(userApiKeys.userId, userId));
  const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));

  return json({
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
  });
}

export async function putRiotAccount(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const body = await parseBody(riotAccountBody, request);
  if (body instanceof Response) return body;
  const { db } = ctx;
  const userId = user.id;
  const [current] = await db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
  const sameIdentity =
    current &&
    current.name.toLowerCase() === body.name.toLowerCase() &&
    current.tag.toLowerCase() === body.tag.toLowerCase() &&
    current.region === body.region;
  // A different Riot ID is another player: forget what was verified for the old one.
  const reset = sameIdentity
    ? {}
    : { puuid: null, rankTier: null, rankName: null, rankRr: null, rankCheckedAt: null, matchesSyncedAt: null };

  await db.transaction(async (tx) => {
    if (!sameIdentity) await tx.delete(matches).where(eq(matches.userId, userId));
    await tx
      .insert(riotAccounts)
      .values({ userId, ...body })
      .onConflictDoUpdate({ target: riotAccounts.userId, set: { ...body, ...reset } });
  });
  return noContent();
}

export async function putApiKey(request: Request, ctx: AppContext, providerName: string) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const provider = providerParam.safeParse(providerName);
  if (!provider.success) return sendError(404, 'unknown_provider');
  const body = await parseBody(apiKeyBody, request);
  if (body instanceof Response) return body;
  const values = {
    userId: user.id,
    provider: provider.data,
    encryptedValue: encrypt(body.value, ctx.secretKey),
    last4: body.value.slice(-4),
  };
  await ctx.db
    .insert(userApiKeys)
    .values(values)
    .onConflictDoUpdate({
      target: [userApiKeys.userId, userApiKeys.provider],
      set: { encryptedValue: values.encryptedValue, last4: values.last4 },
    });
  return noContent();
}

export async function deleteApiKey(request: Request, ctx: AppContext, providerName: string) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const provider = providerParam.safeParse(providerName);
  if (!provider.success) return sendError(404, 'unknown_provider');
  await ctx.db
    .delete(userApiKeys)
    .where(and(eq(userApiKeys.userId, user.id), eq(userApiKeys.provider, provider.data)));
  return noContent();
}

export async function putGeminiModels(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const body = await parseBody(geminiModelsBody, request);
  if (body instanceof Response) return body;
  const models = [...new Set(body.models)];
  await ctx.db
    .insert(userSettings)
    .values({ userId: user.id, geminiModels: models })
    .onConflictDoUpdate({ target: userSettings.userId, set: { geminiModels: models } });
  return noContent();
}
