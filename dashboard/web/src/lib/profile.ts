import { useQuery } from '@tanstack/react-query';
import { mockEmptyProfile, mockProfile } from '../mocks/profile.ts';
import { matchResult } from './home.ts';
import { isMockEmpty } from './mock.ts';
import type { MatchSummary, PrincipleCategory, Profile, ProfileFinding } from './types.ts';

/** Dados fictícios por enquanto: na integração, troque só o queryFn pela chamada à API. */
export function useProfile() {
  const empty = isMockEmpty();
  return useQuery({
    queryKey: ['profile', { empty }],
    queryFn: async (): Promise<Profile> => (empty ? mockEmptyProfile : mockProfile),
  });
}

/** As categorias, na ordem em que aparecem na tabela, com o prefixo dos ids de Princípio de cada uma. */
export const CATEGORIES: { category: PrincipleCategory; prefix: string }[] = [
  { category: 'aim', prefix: 'MIRA' },
  { category: 'movement', prefix: 'MOV' },
  { category: 'positioning', prefix: 'POS' },
  { category: 'decision', prefix: 'DEC' },
  { category: 'utility', prefix: 'UTIL' },
  { category: 'economy', prefix: 'ECO' },
  { category: 'communication', prefix: 'COM' },
];

/** A categoria de um Erro ou Acerto é a do primeiro Princípio. Sem Princípio conhecido, não tem categoria. */
export function categoryOf(finding: Pick<ProfileFinding, 'principles'>): PrincipleCategory | undefined {
  const prefix = finding.principles[0]?.split('-')[0];
  return CATEGORIES.find((entry) => entry.prefix === prefix)?.category;
}

export interface CategoryGroup {
  category: PrincipleCategory;
  mistakes: number;
  strengths: number;
  /** Erros primeiro e, dentro de cada tipo, os que apareceram em mais Partidas. */
  items: ProfileFinding[];
}

/** Todas as 7 categorias, mesmo as vazias ("Nada registrado"). */
export function groupByCategory(findings: ProfileFinding[]): CategoryGroup[] {
  return CATEGORIES.map(({ category }) => {
    const items = findings
      .filter((finding) => categoryOf(finding) === category)
      .sort((a, b) => Number(b.kind === 'mistake') - Number(a.kind === 'mistake') || b.appearances - a.appearances);
    return {
      category,
      mistakes: items.filter((item) => item.kind === 'mistake').length,
      strengths: items.filter((item) => item.kind === 'strength').length,
      items,
    };
  });
}

export interface AgentRecord {
  agent: string;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
}

/** Vitórias e derrotas por agente, do mais jogado para o menos; no empate, o jogado mais recentemente. Espera a lista da mais nova para a mais antiga. */
export function agentRecords(matches: MatchSummary[]): AgentRecord[] {
  const records = new Map<string, AgentRecord>();
  for (const match of matches) {
    const record = records.get(match.agent) ?? { agent: match.agent, matches: 0, wins: 0, losses: 0, draws: 0 };
    const result = matchResult(match);
    record.matches += 1;
    if (result === 'win') record.wins += 1;
    else if (result === 'loss') record.losses += 1;
    else record.draws += 1;
    records.set(match.agent, record);
  }
  // O Map guarda a ordem da primeira aparição, ou seja, a do agente jogado mais recentemente; o sort é estável.
  return [...records.values()].sort((a, b) => b.matches - a.matches);
}

/** Os degraus do eixo vertical: 0, `step`, `2 * step`... até cobrir o maior valor (no mínimo 2 degraus). */
export function axisTicks(max: number, step: number): number[] {
  const count = Math.max(2, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

/** "13/11": dia e mês de uma data ISO. */
/** DD/MM. Uma data sem hora ("2026-12-09") vale no dia local; sem isso o fuso do Brasil a mostraria um dia antes. */
export function shortDate(iso: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

/** A média arredondada para inteiro, como no Início. Espera pelo menos um valor. */
export function mean(values: number[]): number {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}
