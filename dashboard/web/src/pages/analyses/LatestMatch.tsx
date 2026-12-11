import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useMapSplash } from '@/assets/game';
import { AgentPortrait } from '@/components/AgentPortrait';
import { AnalysisStatus } from '@/components/AnalysisStatus';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/i18n';
import { matchResult } from '@/lib/home';
import type { MatchListItem } from '@/lib/types';
import { cn } from '@/lib/utils';

const RESULT_TONE = { win: 'text-ok', loss: 'text-brand', draw: 'text-muted' };

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className={cn('text-xs font-semibold uppercase leading-[15px] tracking-wider', tone ?? 'text-muted')}>{label}</dt>
      <dd className={cn('font-display text-3xl font-medium uppercase tracking-wide tabular-nums', tone)}>{value}</dd>
    </div>
  );
}

export function LatestMatch({ match }: { match: MatchListItem }) {
  const splash = useMapSplash(match.map);
  const result = matchResult(match);

  return (
    <section className="chamfer bg-surface">
      {splash ? <img src={splash} alt="" className="h-[140px] w-full object-cover" /> : <div className="h-[140px] bg-raised" />}
      <div className="flex flex-col gap-5 border-l-2 border-brand pt-5 pr-6 pb-6 pl-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <AgentPortrait agent={match.agent} className="h-16 w-16" />
            <div className="flex flex-col gap-0.5">
              <h2 className="text-sm font-medium leading-[17px] tracking-widest text-brand">{t('analyses.latest')}</h2>
              <h3 className="text-3xl font-medium">{match.map}</h3>
              <p className="text-sm leading-[17px] text-muted">
                {new Date(match.startedAt).toLocaleDateString('pt-BR')} · {match.mode} · {match.rankName}
              </p>
            </div>
          </div>
          <AnalysisStatus status={match.status} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <dl className="flex flex-wrap gap-8">
            <Stat
              label={t(`match.result.${result}`)}
              value={`${match.roundsWon}-${match.roundsLost}`}
              tone={RESULT_TONE[result]}
            />
            <Stat label={t('match.metrics.kda')} value={`${match.kills}/${match.deaths}/${match.assists}`} />
            <Stat label={t('match.metrics.acs')} value={match.acs} />
            <Stat label={t('match.metrics.hs')} value={`${match.hsPercent}%`} />
            <Stat label={t('match.metrics.isolatedDeaths')} value={match.isolatedDeaths} />
          </dl>
          <Link to={`/analyses/${match.id}`} className={buttonVariants({ variant: 'secondary' })}>
            {t('match.report')}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
