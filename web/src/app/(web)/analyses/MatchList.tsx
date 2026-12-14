import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { AgentPortrait } from '@/components/AgentPortrait';
import { AnalysisStatus } from '@/components/AnalysisStatus';
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t, type MessageKey } from '@/i18n';
import { matchResult } from '@/lib/home';
import type { MatchListItem } from '@/lib/types';
import { cn } from '@/lib/utils';

const RESULT_TONE = { win: 'text-ok', loss: 'text-brand', draw: 'text-muted' };

// Larguras em % da coluna de 960 px do desenho (120, 118, 80, 138, 98 e 248 px).
const COLUMNS: { label: MessageKey; width: string }[] = [
  { label: 'match.columns.date', width: 'w-[12.5%]' },
  { label: 'match.columns.map', width: 'w-[12.29%]' },
  { label: 'match.columns.agent', width: 'w-[8.33%]' },
  { label: 'match.columns.score', width: 'w-[14.38%]' },
  { label: 'match.metrics.kda', width: 'w-[10.21%]' },
  { label: 'match.columns.status', width: 'w-[25.83%]' },
];

function Row({ match }: { match: MatchListItem }) {
  const result = matchResult(match);
  const date = new Date(match.startedAt).toLocaleDateString('pt-BR');

  return (
    // O link da última coluna cobre a linha inteira.
    <tr className="relative h-10 odd:bg-surface hover:bg-raised">
      <td>{date}</td>
      <td>{match.map}</td>
      <td>
        <AgentPortrait agent={match.agent} />
      </td>
      <td className={RESULT_TONE[result]}>
        {t(`match.result.${result}`)} {match.roundsWon}-{match.roundsLost}
      </td>
      <td className="tabular-nums">
        {match.kills}/{match.deaths}/{match.assists}
      </td>
      <td>
        <AnalysisStatus status={match.status} />
      </td>
      <td className="pr-3 xl:pr-[38px]">
        <div className="flex items-center justify-end gap-3">
          {match.status === 'interrupted' && (
            // Sem ação até a API existir. Fica acima do link da linha.
            <button
              type="button"
              className="relative z-10 font-display text-sm font-medium uppercase tracking-wider hover:text-brand"
            >
              {t('analyses.resume')}
            </button>
          )}
          <Link
            href={`/analyses/${match.id}`}
            aria-label={t('analyses.open', { map: match.map, date })}
            className="text-muted after:absolute after:inset-0"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </td>
    </tr>
  );
}

const TABLE = 'w-full min-w-[680px] table-fixed text-left text-sm [&_td:first-child]:pl-3 [&_th:first-child]:pl-3';

function TableHead() {
  return (
    <thead>
      <tr className="h-[31px]">
        {COLUMNS.map(({ label, width }) => (
          <th key={label} scope="col" className={cn('text-xs font-semibold uppercase tracking-wider text-muted', width)}>
            {t(label)}
          </th>
        ))}
        <th scope="col">
          <span className="sr-only">{t('match.columns.actions')}</span>
        </th>
      </tr>
    </thead>
  );
}

export function MatchList({ matches }: { matches: MatchListItem[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium leading-[29px]">{t('analyses.list')}</h2>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <TableHead />
          <tbody>
            {matches.map((match) => (
              <Row key={match.id} match={match} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Larguras das barras na ordem de COLUMNS; agente e status são blocos inteiros.
const CELLS = [
  { line: 'w-16' },
  { line: 'w-12' },
  { block: 'h-6 w-6' },
  { line: 'w-[70px]' },
  { line: 'w-[42px]' },
  { block: 'h-6 w-[73px]' },
];

export function MatchListSkeleton() {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium leading-[29px]">{t('analyses.list')}</h2>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <TableHead />
          <tbody>
            {[0, 1, 2, 3, 4, 5, 6].map((row) => (
              <tr key={row} className="h-10 odd:bg-surface">
                {CELLS.map(({ line, block }, i) => (
                  <td key={i}>{line ? <SkeletonLine className="h-[17px]" width={line} /> : <Skeleton className={block} />}</td>
                ))}
                <td className="pr-3 xl:pr-[38px]">
                  <Skeleton className="ml-auto h-4 w-4" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
