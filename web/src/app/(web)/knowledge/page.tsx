'use client';

import { useState } from 'react';
import { PageTitle } from '@/components/PageTitle';
import { Tabs, TabsSkeleton, tabButtonId, tabPanelId, type TabItem } from '@/components/Tabs';
import { Alert } from '@/components/ui/alert';
import { PageSkeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useKnowledge } from '@/lib/knowledge';
import { AgentsTab } from './AgentsTab.tsx';
import { LessonsTab } from './LessonsTab.tsx';
import { PrinciplesSkeleton, PrinciplesTab } from './PrinciplesTab.tsx';

type Tab = 'principles' | 'agents' | 'lessons';

const PREFIX = 'knowledge';
const TABS: TabItem<Tab>[] = [
  { id: 'principles', label: t('knowledge.tabs.principles') },
  { id: 'agents', label: t('knowledge.tabs.agents') },
  { id: 'lessons', label: t('knowledge.tabs.lessons') },
];

function KnowledgeSkeleton() {
  return (
    <PageSkeleton>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={t('knowledge.title')} subtitle={t('knowledge.subtitle')} />
        <SkeletonLine className="h-[19px]" width="w-[217px]" />
      </header>
      <TabsSkeleton labels={TABS.map((tab) => tab.label)} />
      <PrinciplesSkeleton />
    </PageSkeleton>
  );
}

export default function KnowledgePage() {
  const { data, error, isPending } = useKnowledge();
  const [tab, setTab] = useState<Tab>('principles');

  if (isPending) return <KnowledgeSkeleton />;
  if (error) return <Alert>{errorText(error)}</Alert>;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title={t('knowledge.title')} subtitle={t('knowledge.subtitle')} />
        <p className="text-sm leading-[19px] text-muted">
          {t('knowledge.counts', {
            principles: data.principles.length,
            checklists: data.agents.length,
            lessons: data.lessons.length,
          })}
        </p>
      </header>
      <Tabs tabs={TABS} active={tab} onChange={setTab} label={t('knowledge.tabs.label')} prefix={PREFIX} />
      <div role="tabpanel" id={tabPanelId(PREFIX)} aria-labelledby={tabButtonId(PREFIX, tab)}>
        {tab === 'principles' && <PrinciplesTab principles={data.principles} />}
        {tab === 'agents' && <AgentsTab agents={data.agents} />}
        {tab === 'lessons' && <LessonsTab lessons={data.lessons} />}
      </div>
    </div>
  );
}
