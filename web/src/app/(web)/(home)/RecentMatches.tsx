import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { AgentPortrait } from '@/components/AgentPortrait';
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t, type MessageKey } from '@/i18n';
import { averages, matchResult, trend, type Result } from '@/lib/home';
import type { MatchSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

const TREND_ICON = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };
const TREND_TONE = { good: 'text-ok', bad: 'text-brand', neutral: 'text-muted' };
const RESULT_TONE: Record<Result, string> = { win: 'text-ok', loss: 'text-brand', draw: 'text-muted' };
const RESULT_CHIP: Record<Result, string> = {
  win: 'bg-ok/10 text-ok',
  loss: 'bg-brand/10 text-brand',
  draw: 'bg-raised text-muted',
};

function Trend({ value, text }: { value: ReturnType<typeof trend>; text: string }) {
  const Icon = TREND_ICON[value.direction];
  return (
    <p className={cn('flex items-center gap-1 text-xs leading-[15px]', TREND_TONE[value.tone])}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {t('home.recent.last', { value: text })}
    </p>
  );
}

function Metric({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="chamfer flex flex-col gap-1 bg-surface p-4">
      <h3 className="font-sans text-xs font-semibold leading-[15px] tracking-wider text-muted">{label}</h3>
      <p className="font-display text-3xl font-medium uppercase tracking-wide tabular-nums">{value}</p>
      {children}
    </div>
  );
}

function Metrics({ matches }: { matches: MatchSummary[] }) {
  const average = averages(matches);
  const last = matches[0]!;
  const results = matches.map(matchResult);
  const count = (result: Result) => results.filter((r) => r === result).length;

  return (
    <div className="grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-5">
      <Metric label={t('home.recent.results')} value={t('home.recent.record', { wins: count('win'), losses: count('loss') })}>
        <ul className="flex gap-1">
          {results.map((result, i) => (
            <li
              key={matches[i]!.id}
              className={cn('flex h-[18px] w-5 items-center justify-center text-xs font-semibold', RESULT_CHIP[result])}
              aria-label={t(`match.result.${result}`)}
            >
              {t(`match.resultLetter.${result}`)}
            </li>
          ))}
        </ul>
      </Metric>
      <Metric label={t('home.recent.kda')} value={`${average.kills}/${average.deaths}/${average.assists}`}>
        {/* KDA são três números: sem juízo de melhor ou pior. */}
        <Trend value={{ direction: 'flat', tone: 'neutral' }} text={`${last.kills}/${last.deaths}/${last.assists}`} />
      </Metric>
      <Metric label={t('home.recent.acs')} value={average.acs}>
        <Trend value={trend(last.acs, average.acs, 'higher')} text={String(last.acs)} />
      </Metric>
      <Metric label={t('home.recent.hs')} value={`${average.hsPercent}%`}>
        <Trend value={trend(last.hsPercent, average.hsPercent, 'higher')} text={`${last.hsPercent}%`} />
      </Metric>
      <Metric label={t('match.metrics.isolatedDeaths')} value={average.isolatedDeaths}>
        <Trend value={trend(last.isolatedDeaths, average.isolatedDeaths, 'lower')} text={String(last.isolatedDeaths)} />
      </Metric>
    </div>
  );
}

// Larguras em % da coluna de 960 px do desenho (130, 128, 80, 148, 118, 88 e 78 px).
const COLUMNS: { label: MessageKey; width: string }[] = [
  { label: 'match.columns.date', width: 'w-[13.54%]' },
  { label: 'match.columns.map', width: 'w-[13.33%]' },
  { label: 'match.columns.agent', width: 'w-[8.33%]' },
  { label: 'match.columns.result', width: 'w-[15.42%]' },
  { label: 'match.metrics.kda', width: 'w-[12.29%]' },
  { label: 'match.metrics.acs', width: 'w-[9.17%]' },
  { label: 'match.metrics.hs', width: 'w-[8.13%]' },
  { label: 'match.metrics.isolatedDeaths', width: '' },
];

function TableHead() {
  return (
    <thead>
      <tr className="h-[31px]">
        {COLUMNS.map(({ label, width }) => (
          <th key={label} scope="col" className={cn('text-xs font-semibold uppercase tracking-wider text-muted', width)}>
            {t(label)}
          </th>
        ))}
      </tr>
    </thead>
  );
}

const TABLE = 'w-full min-w-[680px] table-fixed text-left text-sm [&_td:first-child]:pl-3 [&_th:first-child]:pl-3';

function MatchesTable({ matches }: { matches: MatchSummary[] }) {
  return (
    <div className="overflow-x-auto">
      <table className={TABLE}>
        <TableHead />
        <tbody>
          {matches.map((match) => {
            const result = matchResult(match);
            return (
              <tr key={match.id} className="h-10 odd:bg-surface">
                <td>{new Date(match.startedAt).toLocaleDateString('pt-BR')}</td>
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
                <td className="tabular-nums">{match.acs}</td>
                <td className="tabular-nums">{match.hsPercent}%</td>
                <td className="tabular-nums">{match.isolatedDeaths}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function RecentMatches({ matches }: { matches: MatchSummary[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium leading-[29px]">{t('home.recent.title', { count: matches.length })}</h2>
      <Metrics matches={matches} />
      <MatchesTable matches={matches} />
    </section>
  );
}

const NONE = '—';
const LABELS: MessageKey[] = [
  'home.recent.results',
  'home.recent.kda',
  'home.recent.acs',
  'home.recent.hs',
  'match.metrics.isolatedDeaths',
];

/** As médias e a tabela sem dado nenhum, enquanto falta configurar. */
export function RecentMatchesPlaceholder() {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium leading-[29px]">{t('home.recent.title', { count: 5 })}</h2>
      <div className="grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-5 [&>*]:min-h-[109px]">
        {LABELS.map((label) => (
          <Metric key={label} label={t(label)} value={NONE} />
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <TableHead />
          <tbody>
            {[0, 1, 2].map((row) => (
              <tr key={row} className="h-10 text-muted odd:bg-surface">
                {COLUMNS.map(({ label }) => (
                  <td key={label}>
                    {label === 'match.columns.agent' ? <span className="block h-6 w-6 bg-raised" aria-hidden /> : NONE}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Larguras das barras de cada coluna, na ordem de COLUMNS; o `null` é o quadrado do retrato.
const CELL_WIDTHS = ['w-16', 'w-12', null, 'w-[66px]', 'w-10', 'w-[18px]', 'w-6', 'w-2'];
const METRIC_WIDTHS = ['w-[104px]', 'w-[97px]', 'w-11', 'w-[57px]', 'w-4'];

export function RecentMatchesSkeleton() {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium leading-[29px]">{t('home.recent.title', { count: 5 })}</h2>
      <div className="grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-5">
        {LABELS.map((label, i) => (
          <Metric key={label} label={t(label)} value={<SkeletonLine className="h-9" width={METRIC_WIDTHS[i]!} />}>
            {/* Em "Resultado" são os quadrados de V e D; nas médias, a tendência. */}
            <div className="flex h-[18px] items-center gap-1">
              {i === 0 ? (
                [0, 1, 2, 3, 4].map((chip) => <Skeleton key={chip} className="h-[18px] w-5" />)
              ) : (
                <>
                  <Skeleton className="h-3.5 w-3.5" />
                  <Skeleton className="h-2.5 w-[74px]" />
                </>
              )}
            </div>
          </Metric>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <TableHead />
          <tbody>
            {[0, 1, 2, 3, 4].map((row) => (
              <tr key={row} className="h-10 odd:bg-surface">
                {CELL_WIDTHS.map((width, i) => (
                  <td key={i}>{width ? <SkeletonLine className="h-[17px]" width={width} /> : <Skeleton className="h-6 w-6" />}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
