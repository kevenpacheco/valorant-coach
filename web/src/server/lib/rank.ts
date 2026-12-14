import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { riotAccounts } from '../db/schema.ts';
import { fetchMmr } from '../services/henrik.ts';

type Account = typeof riotAccounts.$inferSelect;

/** Consulta o Rank atual. Devolve `null` se a HenrikDev não responder. */
export const lookupRank = (apiKey: string, account: Account) =>
  fetchMmr(apiKey, account.region, account.platform, account.name, account.tag)
    .then((mmr) => ({ tier: mmr?.current?.tier ?? null, rr: mmr?.current?.rr ?? null }))
    .catch(() => null);

export async function saveRank(db: Db, userId: string, rank: Awaited<ReturnType<typeof lookupRank>>) {
  await db
    .update(riotAccounts)
    .set({ rankTier: rank?.tier?.id ?? null, rankName: rank?.tier?.name ?? null, rankRr: rank?.rr ?? null, rankCheckedAt: new Date() })
    .where(eq(riotAccounts.userId, userId));
}
