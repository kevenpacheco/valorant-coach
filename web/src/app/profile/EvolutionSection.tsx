import { t } from '@/i18n';
import { mean } from '@/lib/profile';
import type { ProfileMatch } from '@/lib/types';
import { LineChart, type ChartPoint } from './LineChart.tsx';
import { SectionHeading } from './SectionHeading.tsx';

const percent = (value: number) => `${value}%`;

/** Gráficos de ACS, HS%, mortes isoladas e mortes trocadas, uma marca por Partida. Espera a lista da mais nova para a mais antiga e não vazia. */
export function EvolutionSection({ matches }: { matches: ProfileMatch[] }) {
  const oldestFirst = [...matches].reverse();
  const last = matches[0]!;
  const points = (pick: (match: ProfileMatch) => number): ChartPoint[] =>
    oldestFirst.map((match) => ({ date: match.startedAt, map: match.map, value: pick(match) }));

  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title={t('profile.evolution.title')} subtitle={t('profile.evolution.subtitle')} />
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        <LineChart
          label={t('match.metrics.acs')}
          valueText={String(last.acs)}
          hint={t('profile.evolution.average', { value: mean(matches.map((match) => match.acs)) })}
          points={points((match) => match.acs)}
          step={100}
        />
        <LineChart
          label={t('match.metrics.hs')}
          valueText={percent(last.hsPercent)}
          hint={t('profile.evolution.average', { value: percent(mean(matches.map((match) => match.hsPercent))) })}
          points={points((match) => match.hsPercent)}
          step={15}
          format={percent}
        />
        <LineChart
          label={t('match.metrics.isolatedDeaths')}
          valueText={String(last.isolatedDeaths)}
          hint={t('profile.evolution.lowerIsBetter')}
          points={points((match) => match.isolatedDeaths)}
          step={4}
        />
        <LineChart
          label={t('profile.evolution.traded')}
          valueText={t('profile.evolution.tradedOf', { count: last.tradedDeaths, total: last.deaths })}
          hint={t('profile.evolution.higherIsBetter')}
          points={points((match) => match.tradedDeaths)}
          step={4}
        />
      </div>
    </section>
  );
}
