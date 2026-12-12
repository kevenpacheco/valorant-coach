import { ChevronDown, ChevronUp } from 'lucide-react';
import { useId, useState } from 'react';
import { PrincipleTag } from '@/components/PrincipleTag';
import { t } from '@/i18n';
import { CATEGORIES } from '@/lib/profile';
import type { Principle, PrincipleCategory } from '@/lib/types';
import { cn } from '@/lib/utils';
import { LessonLink } from './LessonLink.tsx';

const COLUMNS = 'grid grid-cols-[88px_minmax(0,1fr)_104px] items-center gap-3 px-3';

const categoryId = (category: PrincipleCategory) => `knowledge-category-${category}`;
const categoryName = (category: PrincipleCategory) => t(`profile.findings.categories.${category}`);

function lessonsText(count: number) {
  if (count === 0) return t('knowledge.principles.noLesson');
  return count === 1 ? t('knowledge.principles.lessonsOne') : t('knowledge.principles.lessonsMany', { count });
}

function Shortcuts({ counts }: { counts: Map<PrincipleCategory, number> }) {
  function jump(category: PrincipleCategory) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(categoryId(category))?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <nav aria-label={t('knowledge.principles.shortcuts')} className="flex flex-wrap gap-2">
      {CATEGORIES.map(({ category }) => (
        <button
          key={category}
          type="button"
          onClick={() => jump(category)}
          className="flex items-center gap-1.5 bg-surface px-2.5 py-1.5 transition-colors hover:bg-raised"
        >
          <span className="font-display text-[13px] font-medium uppercase leading-[18px] tracking-[0.6px]">{categoryName(category)}</span>
          <span className="text-xs leading-[17px] text-muted">{counts.get(category) ?? 0}</span>
        </button>
      ))}
    </nav>
  );
}

function PrincipleRow({
  principle,
  open,
  striped,
  onToggle,
}: {
  principle: Principle;
  open: boolean;
  striped: boolean;
  onToggle: () => void;
}) {
  const detailId = useId();
  const Chevron = open ? ChevronUp : ChevronDown;
  const details = [{ label: null, text: principle.rule }, ...principle.sections];

  return (
    <li className={cn('relative', (open || striped) && 'bg-surface')}>
      {open && <span className="absolute inset-y-0 left-0 w-0.5 bg-brand" aria-hidden />}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailId}
        onClick={onToggle}
        className={cn(COLUMNS, 'w-full py-3 text-left focus-visible:outline-offset-[-2px]', open && 'pt-4 pb-0')}
      >
        <span className="flex justify-self-start">
          <PrincipleTag id={principle.id} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={cn('font-semibold', open ? 'text-base leading-5' : 'text-sm leading-[17px]')}>{principle.name}</span>
          {!open && <span className="truncate text-xs leading-[17px] text-muted">{principle.summary}</span>}
        </span>
        <span className="flex items-center justify-between gap-2 text-sm leading-[19px]">
          <span className={principle.lessonCount === 0 ? 'text-muted' : undefined}>{lessonsText(principle.lessonCount)}</span>
          <Chevron className={cn('h-4 w-4 shrink-0', open ? 'text-bone' : 'text-muted')} aria-hidden />
        </span>
      </button>
      <div id={detailId} hidden={!open} className="pt-3 pr-7 pb-4 pl-[112px]">
        <div className="flex flex-col gap-3">
          {details.map(({ label, text }) => (
            <div key={label ?? 'rule'} className="flex flex-col gap-3">
              {label && <h4 className="text-xs font-semibold uppercase leading-[17px] tracking-wider text-muted">{label}</h4>}
              <p className="text-sm leading-[19px]">{text}</p>
            </div>
          ))}
          {principle.sources.length > 0 && (
            <>
              <h4 className="text-xs font-semibold uppercase leading-[17px] tracking-wider text-muted">{t('knowledge.principles.origin')}</h4>
              <ul className="flex flex-col gap-1.5">
                {principle.sources.map((source) => (
                  <li key={source.url}>
                    <LessonLink source={source} className="w-fit gap-2 text-sm leading-[19px]" iconClassName="h-3.5 w-3.5" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

export function PrinciplesTab({ principles }: { principles: Principle[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const counts = new Map<PrincipleCategory, number>();
  for (const principle of principles) counts.set(principle.category, (counts.get(principle.category) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-6">
      <Shortcuts counts={counts} />
      <div>
        <div aria-hidden className={cn(COLUMNS, 'py-2 text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted')}>
          <span>{t('knowledge.principles.columns.id')}</span>
          <span>{t('knowledge.principles.columns.principle')}</span>
          <span>{t('knowledge.principles.columns.lessons')}</span>
        </div>
        {CATEGORIES.map(({ category }) => {
          const items = principles.filter((principle) => principle.category === category);
          if (items.length === 0) return null;
          const openIndex = items.findIndex((principle) => principle.id === openId);
          return (
            <section key={category} aria-labelledby={categoryId(category)}>
              <div className="flex items-center gap-3 bg-raised px-3 py-2.5" id={categoryId(category)}>
                <h3 className="text-base font-medium leading-5 tracking-[0.4px]">{categoryName(category)}</h3>
                <span className="text-xs leading-[15px] text-muted">
                  {t(items.length === 1 ? 'knowledge.principles.countOne' : 'knowledge.principles.count', { count: items.length })}
                </span>
              </div>
              <ul>
                {items.map((principle, index) => (
                  <PrincipleRow
                    key={principle.id}
                    principle={principle}
                    open={principle.id === openId}
                    // A linha aberta fica fora da zebra, como no desenho: as de baixo seguem a contagem sem ela.
                    striped={(index - (openIndex !== -1 && index > openIndex ? 1 : 0)) % 2 === 0}
                    onToggle={() => setOpenId(principle.id === openId ? null : principle.id)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
