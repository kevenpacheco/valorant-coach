// Formato das respostas da API (dashboard/api/src/routes).

export interface User {
  id: string;
  email: string;
  role: 'owner' | 'member';
}

export interface AuthState {
  setupRequired: boolean;
  user: User | null;
}

export type ApiKeyStatus = { configured: false } | { configured: true; last4: string; updatedAt: string };

export interface Settings {
  riotAccount: {
    name: string;
    tag: string;
    region: string;
    platform: string;
    verified: boolean;
    rank: { tier: number | null; name: string; rr: number | null; checkedAt: string } | null;
  } | null;
  apiKeys: { gemini: ApiKeyStatus; henrik: ApiKeyStatus };
  geminiModels: string[];
  recordingsFolder: string;
}

// Início e Análises. Ainda não há rota na API: estes são os formatos que ela vai devolver (mocks/).

export type AnalysisStep = 'match_data' | 'video_log' | 'aim_review' | 'report';

export interface MatchSummary {
  id: string;
  startedAt: string;
  map: string;
  agent: string;
  mode: string;
  rankName: string;
  roundsWon: number;
  roundsLost: number;
  kills: number;
  deaths: number;
  assists: number;
  acs: number;
  hsPercent: number;
  isolatedDeaths: number;
}

export type AnalysisStatus = 'queued' | 'running' | 'interrupted' | 'failed' | 'ready';

/** Uma Partida na lista de Análises, com o status da Análise dela. */
export interface MatchListItem extends MatchSummary {
  status: AnalysisStatus;
}

export interface Focus {
  title: string;
  detail: string;
  drill: string;
}

export interface TopMistake {
  title: string;
  principles: string[];
  appearances: number;
  outOf: number;
  lastDetail: string;
  fix: string;
}

export interface HomeOverview {
  riotAccount: { name: string; tag: string; rank: { tier: number; name: string; rr: number } | null } | null;
  runningAnalysis: { map: string; agent: string; step: AnalysisStep } | null;
  focus: Focus | null;
  topMistake: TopMistake | null;
  /** Analysed Matches, newest first (up to 5). */
  recentMatches: MatchSummary[];
}

export type CheckId = 'database' | 'henrik' | 'gemini' | 'recordings_folder' | 'game_data';

export interface Check {
  id: CheckId;
  status: 'ok' | 'warning' | 'error';
  code: string;
  params?: Record<string, unknown>;
}
