import { Play } from 'lucide-react';
import { PrincipleTag } from '@/components/PrincipleTag';
import { t } from '@/i18n';
import type { Finding, FindingSource } from '@/lib/types';
import { cn } from '@/lib/utils';

type Kind = 'mistake' | 'strength';

const KIND = {
  mistake: { accent: 'border-brand', tone: 'text-brand', advice: 'match.findings.fix' },
  strength: { accent: 'border-ok', tone: 'text-ok', advice: 'match.findings.repeat' },
} as const;

/** Riot (dado) em destaque; Gemini (observação do vídeo) discreta, como as etiquetas de Princípio. */
function SourceTag({ source }: { source: FindingSource }) {
  return (
    <span
      className={cn(
        'px-2 py-0.5 text-[11px] font-semibold uppercase leading-[15px] tracking-wider ring-1 ring-inset',
        source === 'riot' ? 'text-bone ring-bone' : 'text-muted ring-muted',
      )}
    >
      {t(`match.findings.source.${source}`)}
    </span>
  );
}

function FindingCard({ finding, kind, onSeek }: { finding: Finding; kind: Kind; onSeek: (timestamp: string) => void }) {
  const { accent, tone, advice } = KIND[kind];

  return (
    <article className={cn('chamfer flex flex-col gap-2.5 border-l-2 bg-surface py-6 pr-6 pl-[22px]', accent)}>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onSeek(finding.timestamp)}
          aria-label={t('match.findings.play', { time: finding.timestamp })}
          className={cn('flex items-center gap-1.5 text-base font-semibold leading-[22px] tabular-nums', tone)}
        >
          <Play className="h-6 w-6" aria-hidden />
          {finding.timestamp}
        </button>
        {finding.principles.map((id) => (
          <PrincipleTag key={id} id={id} />
        ))}
        {finding.sources.map((source) => (
          <SourceTag key={source} source={source} />
        ))}
      </div>
      <h3 className="text-lg font-medium leading-[25px]">{finding.title}</h3>
      <p className="text-[15px] leading-[1.35]">{finding.what}</p>
      <p className="text-xs font-semibold uppercase leading-[17px] tracking-wider text-muted">{t(advice)}</p>
      <p className="text-sm leading-[19px] text-muted">{finding.advice}</p>
    </article>
  );
}

/** Erros ou Acertos de um Relatório, em duas colunas. Sem Achados, a seção some. */
export function FindingsSection({
  title,
  kind,
  findings,
  onSeek,
}: {
  title: string;
  kind: Kind;
  findings: Finding[];
  onSeek: (timestamp: string) => void;
}) {
  if (findings.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-medium leading-[33px]">{title}</h2>
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        {findings.map((finding) => (
          <FindingCard key={finding.id} finding={finding} kind={kind} onSeek={onSeek} />
        ))}
      </div>
    </section>
  );
}
