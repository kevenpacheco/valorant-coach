import { and, eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { userApiKeys, type ApiKeyProvider } from '../db/schema.ts';
import { decrypt } from './crypto.ts';

export async function readApiKey(db: Db, secretKey: Buffer, userId: string, provider: ApiKeyProvider) {
  const [row] = await db
    .select({ encryptedValue: userApiKeys.encryptedValue })
    .from(userApiKeys)
    .where(and(eq(userApiKeys.userId, userId), eq(userApiKeys.provider, provider)));
  return row ? decrypt(row.encryptedValue, secretKey) : null;
}
