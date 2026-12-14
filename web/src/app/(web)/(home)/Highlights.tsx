import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AgentPortrait } from '@/components/AgentPortrait';
import { PrincipleTag } from '@/components/PrincipleTag';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { matchResult } from '@/lib/home';
import type { MatchSummary, TopMistake } from '@/lib/types';

const NONE = '—';

export function TopMistakeCard({ mistake }: { mistake: TopMistake }) {
  return (
    <section className="chamfer flex flex-col gap-3 border-l-2 border-brand bg-surface py-6 pr-6 pl-[22px]">
      <h2 className="text-sm font-medium leading-[17px] tracking-widest text-brand">{t('home.topMistake.title')}</h2>
      <p className="flex flex-wrap gap-2">
        {mistake.principles.map((id) => (
          <PrincipleTag key={id} id={id} />
        ))}
      </p>
      <h3 className="text-lg font-medium leading-[22px]">{mistake.title}</h3>
      <p className="text-sm leading-[17px]">
        {t('home.topMistake.appearances', { count: mistake.appearances, total: mistake.outOf, detail: mistake.lastDetail })}
      </p>
      <p className="text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted">{t('home.topMistake.fix')}</p>
      <p className="text-sm leading-[17px] text-muted">{mistake.fix}</p>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted">{label}</dt>
      <dd className="font-display text-2xl font-medium leading-[29px] tracking-wide tabular-nums">{value}</dd>
    </div>
  );
}

export function LastMatchCard({ match }: { match: MatchSummary }) {
  const title = t('home.lastMatch.heading', {
    map: match.map,
    result: t(`match.result.${matchResult(match)}`),
    score: `${match.roundsWon}-${match.roundsLost}`,
  });

  return (
    <section className="chamfer flex flex-col items-start gap-3 bg-surface px-6 pt-6 pb-4">
      <h2 className="text-sm font-medium leading-[17px] tracking-widest text-muted">{t('home.lastMatch.title')}</h2>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <AgentPortrait agent={match.agent} className="h-8 w-8" />
          <h3 className="text-lg font-medium leading-[22px]">{title}</h3>
        </div>
        <p className="text-sm leading-[17px] text-muted">
          {new Date(match.startedAt).toLocaleDateString('pt-BR')} · {match.mode} · {match.rankName}
        </p>
      </div>
      <dl className="flex gap-8">
        <Stat label={t('match.metrics.kda')} value={`${match.kills}/${match.deaths}/${match.assists}`} />
        <Stat label={t('match.metrics.acs')} value={match.acs} />
        <Stat label={t('match.metrics.hs')} value={`${match.hsPercent}%`} />
        <Stat label={t('match.metrics.isolatedDeaths')} value={match.isolatedDeaths} />
      </dl>
      <Link href={`/analyses/${match.id}`} className={buttonVariants({ variant: 'secondary' })}>
        {t('match.report')}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}

/** Os dois cards sem dado nenhum: a estrutura do Início enquanto falta configurar. */
export function HighlightsPlaceholder() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="chamfer flex min-h-[232px] flex-col gap-3 border-l-2 border-brand bg-surface py-6 pr-6 pl-[22px]">
        <h2 className="text-sm font-medium leading-[17px] tracking-widest text-brand">{t('home.topMistake.title')}</h2>
        <h3 className="text-lg font-medium leading-[22px]">{NONE}</h3>
        <p className="text-sm leading-[17px]">{NONE}</p>
        <p className="text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted">{t('home.topMistake.fix')}</p>
        <p className="text-sm leading-[17px] text-muted">{NONE}</p>
      </section>
      <section className="chamfer flex min-h-[232px] flex-col items-start gap-3 bg-surface px-6 pt-6 pb-4">
        <h2 className="text-sm font-medium leading-[17px] tracking-widest text-muted">{t('home.lastMatch.title')}</h2>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 bg-raised" aria-hidden />
            <h3 className="text-lg font-medium leading-[22px]">{NONE}</h3>
          </div>
          <p className="text-sm leading-[17px] text-muted">{NONE}</p>
        </div>
        <dl className="flex gap-8">
          <Stat label={t('match.metrics.kda')} value={NONE} />
          <Stat label={t('match.metrics.acs')} value={NONE} />
          <Stat label={t('match.metrics.hs')} value={NONE} />
          <Stat label={t('match.metrics.isolatedDeaths')} value={NONE} />
        </dl>
      </section>
    </div>
  );
}

/** Os dois cards enquanto os dados carregam: os títulos fixos aparecem, o resto é bloco. */
export function HighlightsSkeleton() {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="chamfer flex min-h-[232px] flex-col gap-3 border-l-2 border-brand bg-surface py-6 pr-6 pl-[22px]">
        <h2 className="text-sm font-medium leading-[17px] tracking-widest text-brand">{t('home.topMistake.title')}</h2>
        <div className="flex gap-2">
          {[0, 1, 2].map((tag) => (
            <Skeleton key={tag} className="h-[19px] w-14" />
          ))}
        </div>
        <SkeletonLine className="h-[22px]" width="w-[274px]" />
        <div>
          <SkeletonLine className="h-[17px]" width="w-full" />
          <SkeletonLine className="h-[17px]" width="w-[60%]" />
        </div>
        <p className="text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted">{t('home.topMistake.fix')}</p>
        <SkeletonLine className="h-[17px]" width="w-full" />
      </section>
      <section className="chamfer flex min-h-[232px] flex-col items-start gap-3 bg-surface px-6 pt-6 pb-4">
        <h2 className="text-sm font-medium leading-[17px] tracking-widest text-muted">{t('home.lastMatch.title')}</h2>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8" />
            <SkeletonLine className="h-[22px]" width="w-[180px]" />
          </div>
          <SkeletonLine className="h-[17px]" width="w-[204px]" />
        </div>
        <dl className="flex gap-8">
          <Stat label={t('match.metrics.kda')} value={<SkeletonLine className="h-[29px]" width="w-[75px]" />} />
          <Stat label={t('match.metrics.acs')} value={<SkeletonLine className="h-[29px]" width="w-[33px]" />} />
          <Stat label={t('match.metrics.hs')} value={<SkeletonLine className="h-[29px]" width="w-[46px]" />} />
          <Stat label={t('match.metrics.isolatedDeaths')} value={<SkeletonLine className="h-[29px]" width="w-3.5" />} />
        </dl>
        <Skeleton className="chamfer-sm h-10 w-[158px]" />
      </section>
    </div>
  );
}
