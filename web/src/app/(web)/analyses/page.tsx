'use client';

import Link from 'next/link';
import { EmptyState } from '@/components/EmptyState';
import { SetupNotice } from '@/components/SetupNotice';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/i18n';
import { latestAnalysed, useMatches } from '@/lib/analyses';
import { errorText } from '@/lib/api';
import { setupIssue } from '@/lib/setup';
import { LatestMatch } from './LatestMatch.tsx';
import { MatchList } from './MatchList.tsx';

export default function AnalysesPage() {
  const { data, error, isPending } = useMatches();

  if (isPending) return <p className="text-muted">{t('common.loading')}</p>;
  if (error) {
    const issue = setupIssue(error);
    if (!issue) return <Alert>{errorText(error)}</Alert>;
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl font-medium">{t('analyses.title')}</h1>
          <p className="text-sm leading-[17px] text-muted">{t('analyses.subtitle')}</p>
        </header>
        <SetupNotice issue={issue} />
      </div>
    );
  }

  const latest = latestAnalysed(data);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-medium">{t('analyses.title')}</h1>
          <p className="text-sm leading-[17px] text-muted">{t('analyses.subtitle')}</p>
        </div>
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
