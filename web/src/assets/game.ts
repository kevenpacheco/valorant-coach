// Único ponto que puxa arte do Valorant (valorant-api.com, assets da Riot).
// A arte só está liberada para projeto gratuito ("Legal Jibber Jabber"): para
// trocar ou remover, mexa só aqui. Ver docs/dashboard.md, seção Visual.
import { useQuery } from '@tanstack/react-query';

const VALORANT_API = 'https://valorant-api.com/v1';

interface Tier {
  tier: number;
  tierName: string;
  smallIcon: string | null;
}

async function fetchRankTiers(): Promise<Tier[]> {
  const response = await fetch(`${VALORANT_API}/competitivetiers?language=pt-BR`);
  if (!response.ok) throw new Error(`valorant-api.com ${response.status}`);
  const { data } = (await response.json()) as { data: { tiers: Tier[] }[] };
  // The last set is the current episode's.
  return data.at(-1)?.tiers ?? [];
}

/** Ícone e nome traduzido de um Rank pelo número do tier (o mesmo da HenrikDev). */
export function useRankArt(tier: number | null | undefined) {
  const { data } = useQuery({ queryKey: ['valorant-api', 'tiers'], queryFn: fetchRankTiers, staleTime: Infinity });
  const found = tier == null ? undefined : data?.find((t) => t.tier === tier);
  return { icon: found?.smallIcon ?? null, name: found?.tierName ?? null };
}

interface GameMap {
  displayName: string;
  splash: string | null;
}

async function fetchMaps(): Promise<GameMap[]> {
  const response = await fetch(`${VALORANT_API}/maps`);
  if (!response.ok) throw new Error(`valorant-api.com ${response.status}`);
  const { data } = (await response.json()) as { data: GameMap[] };
  return data;
}

/** Arte larga de um mapa pelo nome (ex.: "Corrode"). */
export function useMapSplash(name: string) {
  const { data } = useQuery({ queryKey: ['valorant-api', 'maps'], queryFn: fetchMaps, staleTime: Infinity });
  return data?.find((map) => map.displayName === name)?.splash ?? null;
}

interface Agent {
  displayName: string;
  displayIcon: string | null;
}

async function fetchAgents(): Promise<Agent[]> {
  const response = await fetch(`${VALORANT_API}/agents?isPlayableCharacter=true`);
  if (!response.ok) throw new Error(`valorant-api.com ${response.status}`);
  const { data } = (await response.json()) as { data: Agent[] };
  return data;
}

/** Retrato de um agente pelo nome (ex.: "Omen"). */
export function useAgentIcon(name: string) {
  const { data } = useQuery({ queryKey: ['valorant-api', 'agents'], queryFn: fetchAgents, staleTime: Infinity });
  return data?.find((agent) => agent.displayName === name)?.displayIcon ?? null;
}
