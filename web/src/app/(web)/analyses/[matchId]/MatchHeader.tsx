import type { ReactNode } from 'react';
import { AgentPortrait } from '@/components/AgentPortrait';
import { AnalysisStatus } from '@/components/AnalysisStatus';
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { matchResult } from '@/lib/home';
import type { MatchDetail } from '@/lib/types';

const RESULT_TONE = { win: 'text-ok', loss: 'text-brand', draw: 'text-muted' };

export function MatchHeader({ match }: { match: MatchDetail }) {
  const result = matchResult(match);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <AgentPortrait agent={match.agent} className="h-10 w-10" />
          <h1 className="text-3xl font-medium leading-[41px]">
            {match.map} ·{' '}
            <span className={RESULT_TONE[result]}>
              {t(`match.result.${result}`)} {match.roundsWon}-{match.roundsLost}
            </span>
          </h1>
        </div>
        <p className="text-sm leading-[19px] text-muted">
          {new Date(match.startedAt).toLocaleDateString('pt-BR')} · {match.mode} · {match.rankName}
        </p>
      </div>
      <AnalysisStatus status={match.status} />
    </header>
  );
}

const METRICS = 'grid grid-cols-2 gap-[15px] md:grid-cols-3 xl:grid-cols-5';

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="chamfer flex flex-col gap-0.5 bg-surface p-4">
      <dt className="text-xs font-semibold uppercase leading-[17px] tracking-wider text-muted">{label}</dt>
      <dd className="font-display text-3xl font-medium uppercase leading-[41px] tabular-nums">{value}</dd>
    </div>
  );
}

export function MatchMetrics({ match }: { match: MatchDetail }) {
  return (
    <dl className={METRICS}>
      <Metric label={t('match.metrics.kda')} value={`${match.kills}/${match.deaths}/${match.assists}`} />
      <Metric label={t('match.metrics.acs')} value={match.acs} />
      <Metric label={t('match.metrics.adr')} value={match.adr} />
      <Metric label={t('match.metrics.hs')} value={`${match.hsPercent}%`} />
      <Metric label={t('match.metrics.isolatedDeaths')} value={match.isolatedDeaths} />
    </dl>
  );
}

export function MatchHeaderSkeleton() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10" />
          <SkeletonLine className="h-[41px]" width="w-[300px]" />
        </div>
        <SkeletonLine className="h-[19px]" width="w-[204px]" />
      </div>
      <Skeleton className="h-6 w-[73px]" />
    </header>
  );
}

export function MatchMetricsSkeleton() {
  return (
    <dl className={METRICS}>
      <Metric label={t('match.metrics.kda')} value={<SkeletonLine className="h-[41px]" width="w-[89px]" />} />
      <Metric label={t('match.metrics.acs')} value={<SkeletonLine className="h-[41px]" width="w-[39px]" />} />
      <Metric label={t('match.metrics.adr')} value={<SkeletonLine className="h-[41px]" width="w-6" />} />
      <Metric label={t('match.metrics.hs')} value={<SkeletonLine className="h-[41px]" width="w-14" />} />
      <Metric label={t('match.metrics.isolatedDeaths')} value={<SkeletonLine className="h-[41px]" width="w-4" />} />
    </dl>
  );
}
