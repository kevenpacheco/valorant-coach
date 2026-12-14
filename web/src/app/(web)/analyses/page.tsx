'use client';

import Link from 'next/link';
import { EmptyState } from '@/components/EmptyState';
import { PageTitle } from '@/components/PageTitle';
import { SetupNotice } from '@/components/SetupNotice';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { latestAnalysed, useMatches } from '@/lib/analyses';
import { errorText } from '@/lib/api';
import { setupIssue } from '@/lib/setup';
import { LatestMatch, LatestMatchSkeleton } from './LatestMatch.tsx';
import { MatchList, MatchListSkeleton } from './MatchList.tsx';

function AnalysesSkeleton() {
  return (
    <PageSkeleton>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={t('analyses.title')} subtitle={t('analyses.subtitle')} />
        <Skeleton className="chamfer-sm h-10 w-[127px]" />
      </header>
      <LatestMatchSkeleton />
      <MatchListSkeleton />
    </PageSkeleton>
  );
}

export default function AnalysesPage() {
  const { data, error, isPending } = useMatches();

  if (isPending) return <AnalysesSkeleton />;
  if (error) {
    const issue = setupIssue(error);
    if (!issue) return <Alert>{errorText(error)}</Alert>;
    return (
      <div className="flex flex-col gap-6">
        <PageTitle title={t('analyses.title')} subtitle={t('analyses.subtitle')} />
        <SetupNotice issue={issue} />
      </div>
    );
  }

  const latest = latestAnalysed(data);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={t('analyses.title')} subtitle={t('analyses.subtitle')} />
        {data.length > 0 && (
          <Link href="/analyses/new" className={buttonVariants()}>
            {t('common.newAnalysis')}
          </Link>
        )}
      </header>
      {latest && <LatestMatch match={latest} />}
      {data.length > 0 ? (
        <MatchList matches={data} />
      ) : (
        <EmptyState title={t('analyses.empty.title')} body={t('analyses.empty.body')} />
      )}
    </div>
  );
}
