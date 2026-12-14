'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FocusCard, FocusSkeleton } from '@/components/FocusCard';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useMatchDetail } from '@/lib/matches';
import type { Report } from '@/lib/types';
import { AimSection } from './AimSection.tsx';
import { FindingsSection } from './Findings.tsx';
import { MatchHeader, MatchHeaderSkeleton, MatchMetrics, MatchMetricsSkeleton } from './MatchHeader.tsx';
import { MatchVideo, useMatchVideo } from './MatchVideo.tsx';
import { panelId, ReportTabs, tabId } from './ReportTabs.tsx';
import { RoundsSection } from './RoundsSection.tsx';

function MatchSkeleton() {
  return (
    <PageSkeleton>
      <MatchHeaderSkeleton />
      <MatchMetricsSkeleton />
      <FocusSkeleton />
      {/* Abas dos Relatórios e o vídeo; os Achados ficam abaixo da dobra. */}
      <div className="flex gap-1">
        <Skeleton className="h-[39px] w-[171px]" />
        <Skeleton className="h-[39px] w-[167px]" />
      </div>
      <Skeleton className="h-[360px] bg-surface" />
    </PageSkeleton>
  );
}

export default function MatchPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const { data: match, error, isPending } = useMatchDetail(matchId);
  const { frame, video, seek } = useMatchVideo();
  const [chosen, setChosen] = useState<Report['author'] | null>(null);

  if (isPending) return <MatchSkeleton />;
  if (error) return <Alert>{errorText(error)}</Alert>;
  if (!match) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>{t('match.notFound')}</p>
        <Link href="/analyses" className={buttonVariants({ variant: 'secondary' })}>
          {t('match.back')}
        </Link>
      </div>
    );
  }

  if (match.status !== 'ready') {
    // Sem desenho no Penpot para a Análise em andamento: só o cabeçalho, as métricas e um aviso.
    return (
      <div className="flex flex-col gap-6">
        <MatchHeader match={match} />
        <MatchMetrics match={match} />
        <p className="text-sm text-muted">{t('match.notReady')}</p>
      </div>
    );
  }

  const report = match.reports.find((candidate) => candidate.author === chosen) ?? match.reports[0];

  return (
    <div className="flex flex-col gap-6">
      <MatchHeader match={match} />
      <MatchMetrics match={match} />
      {report ? (
        <>
          {report.focus && <FocusCard focus={report.focus} />}
          <ReportTabs reports={match.reports} active={report.author} onChange={setChosen} />
          <MatchVideo src={match.videoUrl} frame={frame} video={video} />
          <div id={panelId} role="tabpanel" aria-labelledby={tabId(report.author)} className="flex flex-col gap-6">
            <FindingsSection title={t('match.findings.mistakes')} kind="mistake" findings={report.mistakes} onSeek={seek} />
            <FindingsSection title={t('match.findings.strengths')} kind="strength" findings={report.strengths} onSeek={seek} />
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">{t('match.noReport')}</p>
      )}
      {match.aim && <AimSection aim={match.aim} />}
      {match.rounds.length > 0 && <RoundsSection match={match} />}
    </div>
  );
}
