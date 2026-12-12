'use client';

import { EmptyState } from '@/components/EmptyState';
import { FocusCard } from '@/components/FocusCard';
import { Alert } from '@/components/ui/alert';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useHomeOverview } from '@/lib/home';
import { AnalysisBanner } from './_home/AnalysisBanner.tsx';
import { HomeHeader } from './_home/HomeHeader.tsx';
import { LastMatchCard, TopMistakeCard } from './_home/Highlights.tsx';
import { RecentMatches } from './_home/RecentMatches.tsx';

export default function HomePage() {
  const { data, error, isPending } = useHomeOverview();

  if (isPending) return <p className="text-muted">{t('common.loading')}</p>;
  if (error) return <Alert>{errorText(error)}</Alert>;

  const lastMatch = data.recentMatches[0];

  return (
    <div className="flex flex-col gap-6">
      <HomeHeader account={data.riotAccount} showAction={lastMatch !== undefined} />
      {data.runningAnalysis && <AnalysisBanner analysis={data.runningAnalysis} />}
      {data.focus && <FocusCard focus={data.focus} />}
      {lastMatch ? (
        <>
          <div className="grid gap-6 xl:grid-cols-2">
            {data.topMistake && <TopMistakeCard mistake={data.topMistake} />}
            <LastMatchCard match={lastMatch} />
          </div>
          <RecentMatches matches={data.recentMatches} />
        </>
      ) : (
        <EmptyState title={t('home.empty.title')} body={t('home.empty.body')} />
      )}
    </div>
  );
}
