import { Play } from 'lucide-react';
import { t } from '@/i18n';
import type { KnowledgeSource } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Abre o vídeo da Aula no minuto em que o assunto aparece. */
export function LessonLink({ source, className, iconClassName }: { source: KnowledgeSource; className?: string; iconClassName?: string }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className={cn('flex items-center text-bone hover:text-brand-light hover:underline', className)}
    >
      <Play className={cn('shrink-0 text-brand', iconClassName)} aria-hidden />
      <span>{source.time ? `${source.lesson} · ${source.time}` : source.lesson}</span>
      <span className="sr-only"> {t('knowledge.lessons.newTab')}</span>
    </a>
  );
}
