import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { eq, sql } from 'drizzle-orm';
import { requireUser } from '../auth.ts';
import type { AppContext } from '../context.ts';
import type { Db } from '../db/client.ts';
import { json, sendError } from '../http.ts';
import { isRateLimited } from '../rate-limit.ts';
import { riotAccounts, userSettings } from '../db/schema.ts';
import { ROOT } from '../env.ts';
import { readApiKey } from '../lib/api-keys.ts';
import { listGeminiModels } from '../services/gemini.ts';
import { fetchAccount, fetchMmr, HenrikError } from '../services/henrik.ts';

export type CheckStatus = 'ok' | 'warning' | 'error';

export interface Check {
  id: 'database' | 'henrik' | 'gemini' | 'recordings_folder' | 'game_data';
  status: CheckStatus;
  /** Translated by the web app; `params` fill the message. */
  code: string;
  params?: Record<string, unknown>;
}

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mkv', '.mov']);
const GAME_DATA_MAX_AGE_DAYS = 30;

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function checkDatabase(db: Db): Promise<Check> {
  try {
    await db.execute(sql`select 1`);
    return { id: 'database', status: 'ok', code: 'database_ok' };
  } catch (e) {
    return { id: 'database', status: 'error', code: 'database_error', params: { message: message(e) } };
  }
}

/** Validates the HenrikDev key and the Riot ID together, and refreshes the Rank. */
async function checkHenrik(db: Db, secretKey: Buffer, userId: string): Promise<Check> {
  const id = 'henrik' as const;
  const key = await readApiKey(db, secretKey, userId, 'henrik');
  if (!key) return { id, status: 'error', code: 'henrik_missing_key' };
  const [account] = await db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
  if (!account) return { id, status: 'error', code: 'riot_account_missing' };

  try {
    const info = await fetchAccount(key, account.name, account.tag);
    const mmr = await fetchMmr(key, account.region, account.platform, account.name, account.tag).catch(() => null);
    const tier = mmr?.current?.tier;
    await db
      .update(riotAccounts)
      .set({
        puuid: info.puuid,
        rankTier: tier?.id ?? null,
        rankName: tier?.name ?? null,
        rankRr: mmr?.current?.rr ?? null,
        rankCheckedAt: new Date(),
      })
      .where(eq(riotAccounts.userId, userId));
    const riotId = `${info.name}#${info.tag}`;
    return tier
      ? { id, status: 'ok', code: 'henrik_ok', params: { riotId, rank: tier.name, rr: mmr?.current?.rr ?? null } }
      : { id, status: 'warning', code: 'henrik_no_rank', params: { riotId } };
  } catch (e) {
    if (e instanceof HenrikError && (e.status === 401 || e.status === 403)) {
      return { id, status: 'error', code: 'henrik_invalid_key' };
    }
    if (e instanceof HenrikError && e.status === 404) {
      return { id, status: 'error', code: 'riot_account_not_found', params: { riotId: `${account.name}#${account.tag}` } };
    }
    return { id, status: 'error', code: 'henrik_error', params: { message: message(e) } };
  }
}

async function checkGemini(db: Db, secretKey: Buffer, userId: string): Promise<Check> {
  const id = 'gemini' as const;
  const key = await readApiKey(db, secretKey, userId, 'gemini');
  if (!key) return { id, status: 'error', code: 'gemini_missing_key' };
  const [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId));
  const configured = settings?.geminiModels ?? [];
  try {
    const available = new Set(await listGeminiModels(key));
    const usable = configured.filter((m) => available.has(m));
    const missing = configured.filter((m) => !available.has(m));
    if (usable.length === 0) return { id, status: 'error', code: 'gemini_no_models', params: { missing } };
    return missing.length
      ? { id, status: 'warning', code: 'gemini_some_models_missing', params: { usable, missing } }
      : { id, status: 'ok', code: 'gemini_ok', params: { usable } };
  } catch (e) {
    const text = message(e);
    if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(text)) {
      return { id, status: 'error', code: 'gemini_invalid_key' };
    }
    return { id, status: 'error', code: 'gemini_error', params: { message: text } };
  }
}

async function checkRecordingsFolder(folder: string): Promise<Check> {
  const id = 'recordings_folder' as const;
  try {
    const entries = await readdir(folder, { withFileTypes: true });
    const videos = entries.filter((e) => e.isFile() && VIDEO_EXTENSIONS.has(path.extname(e.name).toLowerCase()));
    return videos.length
      ? { id, status: 'ok', code: 'recordings_ok', params: { folder, videos: videos.length } }
      : { id, status: 'warning', code: 'recordings_empty', params: { folder } };
  } catch {
    return { id, status: 'error', code: 'recordings_missing', params: { folder } };
  }
}

async function checkGameData(): Promise<Check> {
  const id = 'game_data' as const;
  try {
    const { mtime } = await stat(path.join(ROOT, 'conhecimento', 'jogo', 'agentes.md'));
    const days = Math.floor((Date.now() - mtime.getTime()) / 86_400_000);
    return days > GAME_DATA_MAX_AGE_DAYS
      ? { id, status: 'warning', code: 'game_data_old', params: { days } }
      : { id, status: 'ok', code: 'game_data_ok', params: { days } };
  } catch {
    return { id, status: 'error', code: 'game_data_missing' };
  }
}

export async function runDiagnostics(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  if (isRateLimited(request, 'diagnostics', { max: 6, windowMs: 60_000 })) return sendError(429, 'rate_limited');
  const { db, secretKey, recordingsFolder } = ctx;
  const checks = await Promise.all([
    checkDatabase(db),
    checkHenrik(db, secretKey, user.id),
    checkGemini(db, secretKey, user.id),
    checkRecordingsFolder(recordingsFolder),
    checkGameData(),
  ]);
  return json({ checks });
}
