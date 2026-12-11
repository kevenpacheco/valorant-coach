import { ArrowRight, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router';
import { AgentPortrait } from '@/components/AgentPortrait';
import { t } from '@/i18n';
import type { AnalysisStep, HomeOverview } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEPS: AnalysisStep[] = ['match_data', 'video_log', 'aim_review', 'report'];

/** A Análise em andamento: em que etapa está. */
export function AnalysisBanner({ analysis }: { analysis: NonNullable<HomeOverview['runningAnalysis']> }) {
  const current = STEPS.indexOf(analysis.step);
  const label = t('home.analysis.label', {
    map: analysis.map,
    number: current + 1,
    total: STEPS.length,
    step: t(`home.analysis.steps.${analysis.step}`),
  });

  return (
    <section className="chamfer flex items-center justify-between gap-6 bg-surface px-6 py-4">
      <p className="flex items-center gap-2 text-sm">
        <LoaderCircle className="h-6 w-6 animate-spin motion-reduce:animate-none" aria-hidden />
        {t('home.analysis.running')}
      </p>
      <div className="flex w-[600px] min-w-0 flex-col gap-2">
        <p className="flex items-center gap-2 text-sm leading-[17px]">
          <AgentPortrait agent={analysis.agent} />
          {label}
        </p>
        <div
          className="flex gap-1"
          role="progressbar"
          aria-label={label}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={current + 1}
        >
          {STEPS.map((step, i) => (
            <span key={step} className={cn('h-1 flex-1', i < current ? 'bg-ok' : i === current ? 'bg-bone' : 'bg-line')} />
          ))}
        </div>
      </div>
      <Link to="/analyses" className="flex shrink-0 items-center gap-2 text-sm font-semibold leading-[17px] hover:text-brand">
        {t('home.analysis.follow')}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}
