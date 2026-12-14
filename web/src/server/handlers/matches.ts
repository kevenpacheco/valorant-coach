import { and, desc, eq } from 'drizzle-orm';
import { requireUser } from '../auth.ts';
import type { AppContext } from '../context.ts';
import { matches, riotAccounts } from '../db/schema.ts';
import { json, sendError } from '../http.ts';
import type { MatchSummaryData } from '../lib/match-summary.ts';
import { toMatchDetail, toMatchSummary } from '../lib/match-view.ts';
import { syncMatches, type SyncError } from '../lib/riot-sync.ts';

/** Quantas Partidas o Início e o Perfil olham. */
const WINDOW = 5;
const LIST_LIMIT = 50;

/** O que falta nas Configurações é 409; problema na HenrikDev é 502. */
const sendSyncError = (code: SyncError) => sendError(code === 'henrik_error' ? 502 : 409, code);

/** Sincroniza e lê as Partidas salvas, da mais nova para a mais antiga. Sem nenhuma, o erro da sincronização vira a resposta. */
async function loadMatches(ctx: AppContext, userId: string, limit: number) {
  const error = await syncMatches(ctx, userId);
  const rows = await ctx.db
    .select({ id: matches.riotMatchId, summary: matches.summary })
    .from(matches)
    .where(eq(matches.userId, userId))
    .orderBy(desc(matches.startedAt))
    .limit(limit);
  if (!rows.length && error) return sendSyncError(error);
  return rows.map(({ id, summary }) => ({ id, data: summary as MatchSummaryData }));
}

/** A Conta Riot com o Rank, lida depois da sincronização (que atualiza o Rank). */
async function riotAccountSummary(ctx: AppContext, userId: string) {
  const [account] = await ctx.db.select().from(riotAccounts).where(eq(riotAccounts.userId, userId));
  if (!account) return null;
  const { name, tag, rankTier, rankName, rankRr } = account;
  return { name, tag, rank: rankTier !== null && rankName ? { tier: rankTier, name: rankName, rr: rankRr ?? 0 } : null };
}

export async function getOverview(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const found = await loadMatches(ctx, user.id, WINDOW);
  if (found instanceof Response) return found;
  return json({
    riotAccount: await riotAccountSummary(ctx, user.id),
    // Foco, Erro mais recorrente e Análise em andamento só existem com a Análise pelo painel; a tela completa com dados fictícios (lib/riot.ts).
    runningAnalysis: null,
    focus: null,
    topMistake: null,
    recentMatches: found.map(({ id, data }) => toMatchSummary(id, data)),
  });
}

export async function getMatches(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const found = await loadMatches(ctx, user.id, LIST_LIMIT);
  if (found instanceof Response) return found;
  return json(found.map(({ id, data }) => toMatchSummary(id, data)));
}

export async function getMatch(request: Request, ctx: AppContext, matchId: string) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const [row] = await ctx.db
    .select({ summary: matches.summary })
    .from(matches)
    .where(and(eq(matches.userId, user.id), eq(matches.riotMatchId, matchId)));
  if (!row) return sendError(404, 'match_not_found');
  return json(toMatchDetail(matchId, row.summary as MatchSummaryData));
}

export async function getProfile(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;
  const found = await loadMatches(ctx, user.id, WINDOW);
  if (found instanceof Response) return found;
  return json({
    riotAccount: await riotAccountSummary(ctx, user.id),
    focus: null,
    matches: found.map(({ id, data }) => toMatchSummary(id, data)),
    findings: [],
    focusHistory: [],
  });
}
