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

export type CheckId = 'database' | 'henrik' | 'gemini' | 'recordings_folder' | 'game_data';

export interface Check {
  id: CheckId;
  status: 'ok' | 'warning' | 'error';
  code: string;
  params?: Record<string, unknown>;
}
