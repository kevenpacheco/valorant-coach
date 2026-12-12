import { useQuery } from '@tanstack/react-query';
import { api } from './api.ts';
import type { KnowledgeBase } from './types.ts';

export function useKnowledge() {
  return useQuery({
    queryKey: ['knowledge'],
    queryFn: () => api<KnowledgeBase>('GET', '/api/knowledge'),
    staleTime: Infinity,
  });
}
