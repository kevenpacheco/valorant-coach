import { ApiError } from './api.ts';
import type { Settings } from './types.ts';

/** O que impede o painel de buscar as Partidas (códigos da API, server/lib/riot-sync.ts). */
const ISSUES = [
  'riot_account_missing',
  'henrik_missing_key',
  'henrik_invalid_key',
  'riot_account_not_found',
  'henrik_error',
] as const;

export type SetupIssue = (typeof ISSUES)[number];

/** O problema de configuração por trás de um erro da API, se for um. */
export const setupIssue = (error: unknown): SetupIssue | undefined =>
  error instanceof ApiError ? ISSUES.find((issue) => issue === error.code) : undefined;

/** A API para no primeiro que falta; as Configurações dizem tudo o que falta. */
export function missingSetup(issue: SetupIssue, settings: Pick<Settings, 'riotAccount' | 'apiKeys'> | undefined): SetupIssue[] {
  const missing: SetupIssue[] = [];
  if (settings && !settings.riotAccount) missing.push('riot_account_missing');
  if (settings && !settings.apiKeys.henrik.configured) missing.push('henrik_missing_key');
  return missing.length ? missing : [issue];
}

/** O campo de Configurações que resolve cada problema (id do input). Fora do ar não tem o que preencher. */
export const SETUP_FIELD: Record<SetupIssue, string | null> = {
  riot_account_missing: 'riot-name',
  henrik_missing_key: 'key-henrik',
  henrik_invalid_key: 'key-henrik',
  riot_account_not_found: 'riot-name',
  henrik_error: null,
};
