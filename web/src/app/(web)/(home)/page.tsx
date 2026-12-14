'use client';

import { EmptyState } from '@/components/EmptyState';
import { FocusCard } from '@/components/FocusCard';
import { SetupNotice } from '@/components/SetupNotice';
import { Alert } from '@/components/ui/alert';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useHomeOverview } from '@/lib/home';
import { setupIssue } from '@/lib/setup';
import { AnalysisBanner } from './AnalysisBanner.tsx';
import { HomeHeader } from './HomeHeader.tsx';
import { HighlightsPlaceholder, LastMatchCard, TopMistakeCard } from './Highlights.tsx';
import { RecentMatches, RecentMatchesPlaceholder } from './RecentMatches.tsx';

const NO_FOCUS = { title: '—', detail: '—', drill: '—' };

export default function HomePage() {
  const { data, error, isPending } = useHomeOverview();

  if (isPending) return <p className="text-muted">{t('common.loading')}</p>;
  if (error) {
    const issue = setupIssue(error);
    if (!issue) return <Alert>{errorText(error)}</Alert>;
    // Falta configurar: a estrutura da página, sem dados, e o aviso do que preencher.
    return (
      <div className="flex flex-col gap-6">
        <HomeHeader account={null} showAction={false} />
        <SetupNotice issue={issue} />
        <FocusCard focus={NO_FOCUS} />
        <HighlightsPlaceholder />
        <RecentMatchesPlaceholder />
      </div>
    );
  }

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
