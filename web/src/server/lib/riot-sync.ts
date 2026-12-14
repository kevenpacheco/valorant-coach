import { eq } from 'drizzle-orm';
import type { AppContext } from '../context.ts';
import { matches, riotAccounts } from '../db/schema.ts';
import { fetchAccount, fetchMatches, HenrikError } from '../services/henrik.ts';
import { readApiKey } from './api-keys.ts';
import { summarizeMatch } from './match-summary.ts';
import { lookupRank, saveRank } from './rank.ts';

/** Depois disso, abrir uma tela consulta a HenrikDev de novo. */
export const SYNC_TTL_MS = 5 * 60_000;
/** Depois de uma falha com Partidas já salvas, quanto esperar para tentar de novo. */
const RETRY_MS = 60_000;

export type SyncError =
  | 'riot_account_missing'
  | 'henrik_missing_key'
  | 'henrik_invalid_key'
  | 'riot_account_not_found'
  | 'henrik_error';

function errorCode(e: unknown): SyncError {
  if (!(e instanceof HenrikError)) return 'henrik_error';
  if (e.status === 401 || e.status === 403) return 'henrik_invalid_key';
  return e.status === 404 ? 'riot_account_not_found' : 'henrik_error';
}

/**
 * Traz as competitivas novas da HenrikDev para o banco, no máximo uma vez a cada `SYNC_TTL_MS`.
 * Devolve o motivo quando não deu; quem chama decide se as Partidas já salvas bastam.
 */
export async function syncMatches({ db, secretKey }: AppContext, userId: string): Promise<SyncError | null> {
  const [account] = await db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
  if (!account) return 'riot_account_missing';
  if (account.matchesSyncedAt && Date.now() - account.matchesSyncedAt.getTime() < SYNC_TTL_MS) return null;
  const key = await readApiKey(db, secretKey, userId, 'henrik');
  if (!key) return 'henrik_missing_key';

  const setSyncedAt = (at: Date, puuid?: string) =>
    db.update(riotAccounts).set({ matchesSyncedAt: at, ...(puuid ? { puuid } : {}) }).where(eq(riotAccounts.userId, userId));

  try {
    const puuid = account.puuid ?? (await fetchAccount(key, account.name, account.tag)).puuid;
    const [found, rank] = await Promise.all([
      fetchMatches(key, account.region, account.platform, account.name, account.tag),
      lookupRank(key, account),
    ]);

    const rows = found.flatMap((match) => {
      if (match.metadata.is_completed === false) return [];
      try {
        const summary = summarizeMatch(match, puuid);
        if (!summary) return [];
        return [{ userId, riotMatchId: match.metadata.match_id, startedAt: new Date(match.metadata.started_at), raw: match, summary }];
      } catch (e) {
        // Uma Partida em formato inesperado não pode esconder as outras.
        console.error(`Partida ${match.metadata.match_id} ignorada:`, e);
        return [];
      }
    });
    if (rows.length) await db.insert(matches).values(rows).onConflictDoNothing();
    // Sem resposta do MMR, o último Rank conhecido continua valendo.
    if (rank) await saveRank(db, userId, rank);
    await setSyncedAt(new Date(), puuid);
    return null;
  } catch (e) {
    console.error('Falha ao sincronizar com a HenrikDev:', e instanceof Error ? e.message : e);
    const [stored] = await db.select({ id: matches.riotMatchId }).from(matches).where(eq(matches.userId, userId)).limit(1);
    if (stored) await setSyncedAt(new Date(Date.now() - SYNC_TTL_MS + RETRY_MS));
    return errorCode(e);
  }
}
