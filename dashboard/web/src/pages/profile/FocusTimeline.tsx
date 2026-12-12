import { t } from '@/i18n';
import { shortDate } from '@/lib/profile';
import type { FocusHistoryEntry } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SectionHeading } from './SectionHeading.tsx';

/** "Atual · ainda sem Partidas novas" no Foco de agora; "Durou 3 Partidas" nos que já passaram. */
function durationText(entry: FocusHistoryEntry, current: boolean) {
  if (current) {
    const fresh = entry.matches - 1;
    if (fresh <= 0) return t('profile.timeline.currentNone');
    return fresh === 1 ? t('profile.timeline.currentOne') : t('profile.timeline.currentMany', { count: fresh });
  }
  return entry.matches === 1 ? t('profile.timeline.lastedOne') : t('profile.timeline.lastedMany', { count: entry.matches });
}

/** Do Foco mais novo para o mais antigo. O primeiro é o atual: marcador `brand` e texto em negrito. */
export function FocusTimeline({ history }: { history: FocusHistoryEntry[] }) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title={t('profile.timeline.title')} />
      <ol className="chamfer flex flex-col gap-5 bg-surface p-6">
        {history.map((entry, index) => {
          const current = index === 0;
          return (
            <li key={entry.startedAt} className="flex items-start gap-4">
              <span aria-hidden className={cn('mt-1 h-2 w-2 shrink-0', current ? 'bg-brand' : 'bg-field-line')} />
              <p className="w-32 shrink-0 text-sm leading-[17px] text-muted">
                {shortDate(entry.startedAt)} · {entry.map}
              </p>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className={cn('text-sm leading-[17px]', current && 'font-semibold')}>{entry.title}</p>
                <p className="text-xs leading-[15px] text-muted">{durationText(entry, current)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
