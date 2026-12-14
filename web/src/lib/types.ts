// Formato das respostas da API (web/src/server/handlers).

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

// Partida (detalhe). Ainda não há rota na API: estes são os formatos que ela vai devolver (mocks/match.ts).

export type FindingSource = 'riot' | 'gemini';

/** Um Achado (Erro ou Acerto). `advice` é o "Como corrigir" do Erro ou o "Por que repetir" do Acerto. */
export interface Finding {
  id: string;
  /** Momento do vídeo, MM:SS. */
  timestamp: string;
  principles: string[];
  sources: FindingSource[];
  title: string;
  what: string;
  advice: string;
}

/** Um Relatório da Partida. Os Relatórios vêm com o principal primeiro. */
export interface Report {
  author: 'claude' | 'gemini';
  focus: Focus | null;
  mistakes: Finding[];
  strengths: Finding[];
}

export type AimMovement = 'moving' | 'still';
export type AimHeight = 'head' | 'chest' | 'off_target';

export interface AimDuel {
  timestamp: string;
  movement: AimMovement;
  height: AimHeight;
}

export type Side = 'attack' | 'defense';

export interface RoundResult {
  number: number;
  won: boolean;
}

/** A sua morte num Round perdido. */
export interface RoundDeath {
  round: number;
  timestamp: string;
  description: string;
}

export interface MatchDetail extends MatchListItem {
  adr: number;
  /** Gravação local da Partida. Sem ela, o player mostra só o aviso. */
  videoUrl: string | null;
  /** Lado jogado nos Rounds 1 a 12. */
  firstHalfSide: Side;
  reports: Report[];
  /** Resumo (texto do Relatório) e os duelos conferidos. */
  aim: { summary: string; duels: AimDuel[] } | null;
  rounds: RoundResult[];
  roundDeaths: RoundDeath[];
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

// Perfil. Ainda não há rota na API: estes são os formatos que ela vai devolver (mocks/profile.ts).

/** As 7 categorias de Princípio. Um Erro ou Acerto conta na categoria do primeiro Princípio dele. */
export type PrincipleCategory = 'aim' | 'movement' | 'positioning' | 'decision' | 'utility' | 'economy' | 'communication';

/** Como o jogador está em relação a esse Erro ou Acerto (e não a frequência dele). */
export type Trend = 'improving' | 'worsening' | 'same' | 'first';

/** Um Erro ou Acerto recorrente do Perfil. `detail` é o que aconteceu na última vez. */
export interface ProfileFinding {
  id: string;
  kind: 'mistake' | 'strength';
  title: string;
  detail: string;
  principles: string[];
  /** Em quantas Partidas da janela apareceu. */
  appearances: number;
  /** Data da última Partida em que apareceu. */
  lastSeen: string;
  trend: Trend;
}

export interface ProfileMatch extends MatchSummary {
  tradedDeaths: number;
}

/** Um Foco que o jogador já teve. `matches` conta as Partidas analisadas sob ele, a em que foi definido inclusive. */
export interface FocusHistoryEntry {
  startedAt: string;
  map: string;
  title: string;
  matches: number;
}

export interface Profile {
  riotAccount: HomeOverview['riotAccount'];
  focus: Focus | null;
  /** Partidas analisadas da janela do Perfil, da mais nova para a mais antiga (até 5). */
  matches: ProfileMatch[];
  findings: ProfileFinding[];
  /** Do mais novo para o mais antigo: o primeiro é o Foco atual. */
  focusHistory: FocusHistoryEntry[];
}

export type CheckId = 'database' | 'henrik' | 'gemini' | 'recordings_folder' | 'game_data';

export interface Check {
  id: CheckId;
  status: 'ok' | 'warning' | 'error';
  code: string;
  params?: Record<string, unknown>;
}

/** Um link de Aula com o minuto em que o assunto aparece. */
export interface KnowledgeSource {
  /** "canal · título da Aula" */
  lesson: string;
  /** "mm:ss"; vazio quando o link abre o vídeo todo. */
  time: string;
  url: string;
  videoId?: string | undefined;
}

export interface Principle {
  /** Estável, ex.: MIRA-01. */
  id: string;
  category: PrincipleCategory;
  name: string;
  rule: string;
  /** A primeira frase da regra, a linha de resumo da tabela. */
  summary: string;
  /** "Na gravação" e "Nos dados": como o erro aparece. */
  sections: { label: string; text: string }[];
  sources: KnowledgeSource[];
  /** Aulas diferentes que citam o Princípio (dois minutos da mesma Aula contam uma vez). */
  lessonCount: number;
}

export interface ChecklistItem {
  title: string;
  description: string;
  principles: string[];
  sources: KnowledgeSource[];
}

export interface KnowledgeAgent {
  name: string;
  role: string;
  /** A Aula foi lida por um modelo mais fraco. */
  unreliable: boolean;
  items: ChecklistItem[];
}

export interface KnowledgeLesson {
  id: string;
  title: string;
  url: string;
  channel: string | null;
  agents: string[];
  /** AAAA-MM-DD */
  readOn: string;
  unreliable: boolean;
  /** Ids dos Princípios que citam a Aula. */
  principles: string[];
}

export interface KnowledgeBase {
  principles: Principle[];
  agents: KnowledgeAgent[];
  lessons: KnowledgeLesson[];
}

// O que a API já devolve: só o que vem da Riot. O resto das telas ainda é fictício (lib/riot.ts junta os dois).

export interface RiotMatchSummary extends Omit<MatchSummary, 'rankName'> {
  rankTier: number | null;
  tradedDeaths: number;
}

export interface RiotRoundDeath {
  round: number;
  /** Tempo desde o começo do Round, M:SS (sem vídeo não há timestamp do vídeo). */
  time: string;
  killerAgent: string | null;
  weapon: string | null;
  location: string | null;
  distance: number | null;
  traded: boolean;
  nearestAllyDistance: number | null;
}

export interface RiotMatchDetail extends RiotMatchSummary {
  adr: number;
  firstHalfSide: Side;
  rounds: RoundResult[];
  /** As mortes do jogador nos Rounds perdidos. */
  roundDeaths: RiotRoundDeath[];
}

export interface RiotOverview {
  riotAccount: HomeOverview['riotAccount'];
}
