import { ExternalLink } from 'lucide-react';
import { PrincipleTag } from '@/components/PrincipleTag';
import { t } from '@/i18n';
import { shortDate } from '@/lib/profile';
import type { KnowledgeLesson } from '@/lib/types';
import { cn } from '@/lib/utils';
import { UnreliableBadge } from './UnreliableBadge.tsx';

const ROW = 'grid grid-cols-[minmax(0,1fr)_348px_56px] items-center gap-4 px-3';
const HEADER = 'py-2 text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted';

function LessonRow({ lesson, striped }: { lesson: KnowledgeLesson; striped: boolean }) {
  const meta = [lesson.channel ?? t('knowledge.lessons.unknownChannel'), lesson.agents.join(', ')].filter(Boolean).join(' · ');

  return (
    <li className={cn(ROW, 'py-3', striped && 'bg-surface')}>
      <div className="flex min-w-0 flex-col gap-1">
        <a
          href={lesson.url}
          target="_blank"
          rel="noreferrer"
          className="flex w-fit max-w-full items-center gap-2 text-sm font-semibold leading-[17px] hover:text-brand-light hover:underline"
        >
          <span className="min-w-0">{lesson.title}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">{t('knowledge.lessons.newTab')}</span>
        </a>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-[17px] text-muted">
          <span>{meta}</span>
          {lesson.unreliable && <UnreliableBadge />}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {lesson.principles.length > 0 ? (
          lesson.principles.map((id) => <PrincipleTag key={id} id={id} />)
        ) : (
          <span className="text-xs leading-[17px] text-muted">{t('knowledge.lessons.noPrinciples')}</span>
        )}
      </div>
      <time dateTime={lesson.readOn} className="text-sm leading-[19px] text-muted">
        {shortDate(lesson.readOn)}
      </time>
    </li>
  );
}

export function LessonsTab({ lessons }: { lessons: KnowledgeLesson[] }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="flex flex-wrap items-center gap-x-1.5 text-sm leading-[19px] text-muted">
        {t('knowledge.lessons.howTo')}
        <code className="font-mono text-[13px] text-bone">{t('knowledge.lessons.command')}</code>
      </p>
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          <div aria-hidden className={cn(ROW, HEADER)}>
            <span>{t('knowledge.lessons.columns.lesson')}</span>
            <span>{t('knowledge.lessons.columns.principles')}</span>
            <span>{t('knowledge.lessons.columns.readOn')}</span>
          </div>
          <ul>
            {lessons.map((lesson, index) => (
              <LessonRow key={lesson.id} lesson={lesson} striped={index % 2 === 0} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
