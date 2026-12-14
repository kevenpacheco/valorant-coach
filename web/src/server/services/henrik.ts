const BASE = 'https://api.henrikdev.xyz';

export class HenrikError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(apiKey: string, route: string): Promise<T> {
  const response = await fetch(BASE + route, {
    headers: { Authorization: apiKey, Accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await response.json().catch(() => null)) as { data?: T; errors?: { message: string }[] } | null;
  if (!response.ok) {
    const detail = body?.errors?.map((e) => e.message).join('; ') || response.statusText;
    throw new HenrikError(response.status, detail);
  }
  return body?.data as T;
}

const path = (...parts: string[]) => parts.map(encodeURIComponent).join('/');

export interface RiotAccountInfo {
  puuid: string;
  name: string;
  tag: string;
  region: string;
  account_level: number;
}

export const fetchAccount = (apiKey: string, name: string, tag: string) =>
  call<RiotAccountInfo>(apiKey, `/valorant/v1/account/${path(name, tag)}`);

export interface Mmr {
  current?: { tier?: { id: number; name: string }; rr?: number };
}

export const fetchMmr = (apiKey: string, region: string, platform: string, name: string, tag: string) =>
  call<Mmr>(apiKey, `/valorant/v3/mmr/${path(region, platform, name, tag)}`);

/** Os campos de uma Partida (v4) que o painel usa; o resto vai junto para o banco. */
export interface RiotMatch {
  metadata: { match_id: string; started_at: string; is_completed?: boolean; map?: { id?: string; name?: string } };
  players: { puuid: string; tier?: { id?: number } }[];
}

/** As competitivas mais recentes (a HenrikDev devolve no máximo 10 por chamada). */
export const fetchMatches = (apiKey: string, region: string, platform: string, name: string, tag: string) =>
  call<RiotMatch[] | null>(apiKey, `/valorant/v4/matches/${path(region, platform, name, tag)}?mode=competitive&size=10`).then(
    (found) => found ?? [],
  );
