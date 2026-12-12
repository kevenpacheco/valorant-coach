import { CircleAlert, CircleCheck, CircleX, Clock, LoaderCircle, type LucideIcon } from 'lucide-react';
import { t } from '@/i18n';
import type { AnalysisStatus as Status } from '@/lib/types';
import { cn } from '@/lib/utils';

const STATUS: Record<Status, { icon: LucideIcon; tone: string }> = {
  queued: { icon: Clock, tone: 'text-muted' },
  running: { icon: LoaderCircle, tone: 'text-bone' },
  interrupted: { icon: CircleAlert, tone: 'text-warn' },
  failed: { icon: CircleX, tone: 'text-brand' },
  ready: { icon: CircleCheck, tone: 'text-ok' },
};

/** Status de uma Análise: sempre ícone e texto. */
export function AnalysisStatus({ status }: { status: Status }) {
  const { icon: Icon, tone } = STATUS[status];
  return (
    <span className={cn('flex items-center gap-2 text-sm', tone)}>
      <Icon
        className={cn('h-6 w-6 shrink-0', status === 'running' && 'animate-spin motion-reduce:animate-none')}
        aria-hidden
      />
      {t(`analysisStatus.${status}`)}
    </span>
  );
}
