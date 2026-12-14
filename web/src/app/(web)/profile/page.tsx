'use client';

import { EmptyState } from '@/components/EmptyState';
import { FocusCard, FocusSkeleton } from '@/components/FocusCard';
import { PageTitle } from '@/components/PageTitle';
import { RiotAccountSkeleton, RiotAccountSummary } from '@/components/RiotAccountSummary';
import { SetupNotice } from '@/components/SetupNotice';
import { Alert } from '@/components/ui/alert';
import { PageSkeleton } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { setupIssue } from '@/lib/setup';
import { useProfile } from '@/lib/profile';
import { AgentRecords, AgentRecordsSkeleton } from './AgentRecords.tsx';
import { EvolutionSection } from './EvolutionSection.tsx';
import { FindingsTable, FindingsTableSkeleton } from './FindingsTable.tsx';
import { FocusTimeline } from './FocusTimeline.tsx';

function ProfileSkeleton() {
  return (
    <PageSkeleton>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={t('profile.title')} subtitle={t('profile.subtitle')} />
        <RiotAccountSkeleton />
      </header>
      <AgentRecordsSkeleton />
      <FocusSkeleton />
      <FindingsTableSkeleton />
    </PageSkeleton>
  );
}

export default function ProfilePage() {
  const { data, error, isPending } = useProfile();

  if (isPending) return <ProfileSkeleton />;
  if (error) {
    const issue = setupIssue(error);
    if (!issue) return <Alert>{errorText(error)}</Alert>;
    return (
      <div className="flex flex-col gap-6">
        <PageTitle title={t('profile.title')} subtitle={t('profile.subtitle')} />
        <SetupNotice issue={issue} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={t('profile.title')} subtitle={t('profile.subtitle')} />
        {data.riotAccount && <RiotAccountSummary account={data.riotAccount} />}
      </header>
      {data.matches.length > 0 ? (
        <>
          <AgentRecords matches={data.matches} />
          {data.focus && <FocusCard focus={data.focus} />}
          <FindingsTable findings={data.findings} total={data.matches.length} />
          <EvolutionSection matches={data.matches} />
          {data.focusHistory.length > 0 && <FocusTimeline history={data.focusHistory} />}
        </>
      ) : (
        <EmptyState title={t('profile.empty.title')} body={t('profile.empty.body')} />
      )}
    </div>
  );
}
