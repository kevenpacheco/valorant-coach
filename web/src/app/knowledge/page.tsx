'use client';

import { useState } from 'react';
import { Tabs, tabButtonId, tabPanelId, type TabItem } from '@/components/Tabs';
import { Alert } from '@/components/ui/alert';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useKnowledge } from '@/lib/knowledge';
import { AgentsTab } from './AgentsTab.tsx';
import { LessonsTab } from './LessonsTab.tsx';
import { PrinciplesTab } from './PrinciplesTab.tsx';

type Tab = 'principles' | 'agents' | 'lessons';

const PREFIX = 'knowledge';
const TABS: TabItem<Tab>[] = [
  { id: 'principles', label: t('knowledge.tabs.principles') },
  { id: 'agents', label: t('knowledge.tabs.agents') },
  { id: 'lessons', label: t('knowledge.tabs.lessons') },
];

export default function KnowledgePage() {
  const { data, error, isPending } = useKnowledge();
  const [tab, setTab] = useState<Tab>('principles');

  if (isPending) return <p className="text-muted">{t('common.loading')}</p>;
  if (error) return <Alert>{errorText(error)}</Alert>;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-medium">{t('knowledge.title')}</h1>
          <p className="text-sm leading-[17px] text-muted">{t('knowledge.subtitle')}</p>
        </div>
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
