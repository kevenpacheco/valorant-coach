import { useRef, type KeyboardEvent } from 'react';
import { t } from '@/i18n';
import type { Report } from '@/lib/types';
import { cn } from '@/lib/utils';

export const tabId = (author: Report['author']) => `report-tab-${author}`;
export const panelId = 'report-panel';

/** Uma aba por Relatório, o principal primeiro. Setas e Home/End trocam de aba. */
export function ReportTabs({
  reports,
  active,
  onChange,
}: {
  reports: Report[];
  active: Report['author'];
  onChange: (author: Report['author']) => void;
}) {
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = reports.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[
      event.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    const author = reports[next]!.author;
    onChange(author);
    tabs.current[author]?.focus();
  }

  return (
    <div role="tablist" aria-label={t('match.tabs.label')} className="flex gap-1">
      {reports.map(({ author }, index) => {
        const selected = author === active;
        return (
          <button
            key={author}
            ref={(element) => {
              tabs.current[author] = element;
            }}
            type="button"
            role="tab"
            id={tabId(author)}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(author)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'px-4 py-2.5 font-display text-sm font-medium uppercase leading-[19px] tracking-wider transition-colors',
              selected ? 'bg-raised text-bone' : 'text-muted hover:bg-raised hover:text-bone',
            )}
          >
            {t(`match.tabs.${author}`)}
          </button>
        );
      })}
    </div>
  );
}
