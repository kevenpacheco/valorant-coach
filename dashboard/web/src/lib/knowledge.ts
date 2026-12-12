import { useQuery } from '@tanstack/react-query';
import principlesMarkdown from '../../../../conhecimento/principios.md?raw';
import { parseKnowledge } from './knowledge-parse.ts';
import type { KnowledgeBase } from './types.ts';

// Dados reais, lidos de conhecimento/ na hora do build. Na integração, troque só o queryFn pela chamada à API.
const lessonFiles = Object.values(
  import.meta.glob<string>('../../../../conhecimento/aulas/*.md', { query: '?raw', import: 'default', eager: true }),
);

export function useKnowledge() {
  return useQuery({
    queryKey: ['knowledge'],
    queryFn: async (): Promise<KnowledgeBase> => parseKnowledge(principlesMarkdown, lessonFiles),
    staleTime: Infinity,
  });
}
