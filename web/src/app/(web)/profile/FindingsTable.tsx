import { CircleCheck, CircleX, Minus, Plus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { PrincipleTag } from '@/components/PrincipleTag';
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import { groupByCategory, shortDate, type CategoryGroup } from '@/lib/profile';
import type { ProfileFinding, Trend } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SectionHeading } from './SectionHeading.tsx';

const TREND: Record<Trend, { icon: LucideIcon; tone: string }> = {
  improving: { icon: TrendingUp, tone: 'text-ok' },
  worsening: { icon: TrendingDown, tone: 'text-brand' },
  same: { icon: Minus, tone: 'text-muted' },
  first: { icon: Plus, tone: 'text-muted' },
};

/** Tendência do jogador no assunto (não da frequência): ícone e texto, nunca só cor. */
function TrendLabel({ trend }: { trend: Trend }) {
  const { icon: Icon, tone } = TREND[trend];
  return (
    <span className={cn('flex items-center gap-1.5 text-xs leading-[15px]', tone)}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      {t(`profile.findings.trend.${trend}`)}
    </span>
  );
}

function countText({ mistakes, strengths }: CategoryGroup) {
  if (mistakes + strengths === 0) return t('profile.findings.count.none');
  const parts = [];
  if (mistakes > 0) {
    parts.push(mistakes === 1 ? t('profile.findings.count.mistakeOne') : t('profile.findings.count.mistakeMany', { count: mistakes }));
  }
  if (strengths > 0) {
    parts.push(strengths === 1 ? t('profile.findings.count.strengthOne') : t('profile.findings.count.strengthMany', { count: strengths }));
  }
  return parts.join(' · ');
}

function FindingRow({ finding, total, striped }: { finding: ProfileFinding; total: number; striped: boolean }) {
  const mistake = finding.kind === 'mistake';
  const Icon = mistake ? CircleX : CircleCheck;

  return (
    <tr className={cn(striped && 'bg-surface')}>
      <td className="py-3 pr-2 pl-3 align-middle">
        <div className="flex items-center gap-3">
          <Icon className={cn('h-5 w-5 shrink-0', mistake ? 'text-brand' : 'text-ok')} aria-hidden />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-semibold leading-[17px]">{finding.title}</p>
            <p className="text-xs leading-[15px] text-muted">
              {t(mistake ? 'profile.findings.mistake' : 'profile.findings.strength')} · {finding.detail}
            </p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-2 align-middle">
        <div className="flex flex-wrap gap-1.5">
          {finding.principles.map((id) => (
            <PrincipleTag key={id} id={id} />
          ))}
        </div>
      </td>
      <td className="py-3 pr-2 align-middle text-sm leading-[17px] tabular-nums">
        {t('profile.findings.outOf', { count: finding.appearances, total })}
      </td>
      <td className="py-3 pr-2 align-middle text-sm leading-[17px] tabular-nums text-muted">{shortDate(finding.lastSeen)}</td>
      <td className="py-3 pr-3 align-middle">
        <TrendLabel trend={finding.trend} />
      </td>
    </tr>
  );
}

const HEADER = 'py-2 pr-2 text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted';

/** A tabela sem as linhas: larguras das colunas e cabeçalho. */
function TableFrame({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[800px] table-fixed border-collapse text-left">
        <caption className="sr-only">{t('profile.findings.title')}</caption>
        <colgroup>
          <col />
          <col className="w-[220px]" />
          <col className="w-[88px]" />
          <col className="w-[92px]" />
          <col className="w-[140px]" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className={cn(HEADER, 'pl-3')}>
              {t('profile.findings.columns.finding')}
            </th>
            <th scope="col" className={HEADER}>
              {t('profile.findings.columns.principles')}
            </th>
            <th scope="col" className={HEADER}>
              {t('profile.findings.columns.matches')}
            </th>
            <th scope="col" className={HEADER}>
              {t('profile.findings.columns.lastSeen')}
            </th>
            <th scope="col" className={cn(HEADER, 'pr-3')}>
              {t('profile.findings.columns.trend')}
            </th>
          </tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

/** Erros e Acertos recorrentes nas últimas Partidas, por categoria de Princípio. Categoria sem nada aparece como "Nada registrado". */
export function FindingsTable({ findings, total }: { findings: ProfileFinding[]; total: number }) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading
        title={t('profile.findings.title')}
        subtitle={t(total === 1 ? 'profile.findings.subtitleOne' : 'profile.findings.subtitle', { count: total })}
      />
      <TableFrame>
        {groupByCategory(findings).map((group) => (
          <tbody key={group.category}>
            <tr className="bg-raised">
              <th scope="rowgroup" colSpan={5} className="px-3 py-2.5 text-left font-normal">
                <div className="flex items-center gap-3">
                  <span className="font-display text-base font-medium uppercase leading-5 tracking-wide">
                    {t(`profile.findings.categories.${group.category}`)}
                  </span>
                  <span className="text-xs leading-[15px] text-muted">{countText(group)}</span>
                </div>
              </th>
            </tr>
            {group.items.map((finding, index) => (
              <FindingRow key={finding.id} finding={finding} total={total} striped={index % 2 === 0} />
            ))}
          </tbody>
        ))}
      </TableFrame>
    </section>
  );
}

/** Só as duas primeiras categorias, que é o que cabe na tela. */
const SKELETON_GROUPS = [
  { category: 'aim', rows: 2 },
  { category: 'movement', rows: 1 },
] as const;

export function FindingsTableSkeleton() {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeading title={t('profile.findings.title')} subtitle={t('profile.findings.subtitle', { count: 5 })} />
      <TableFrame>
        {SKELETON_GROUPS.map(({ category, rows }) => (
          <tbody key={category}>
            <tr className="bg-raised">
              <th scope="rowgroup" colSpan={5} className="px-3 py-2.5 text-left font-normal">
                <div className="flex items-center gap-3">
                  <span className="font-display text-base font-medium uppercase leading-5 tracking-wide">
                    {t(`profile.findings.categories.${category}`)}
                  </span>
                  <SkeletonLine className="h-[15px]" width="w-[78px]" />
                </div>
              </th>
            </tr>
            {Array.from({ length: rows }, (_, row) => (
              <tr key={row} className={cn(row % 2 === 0 && 'bg-surface')}>
                <td className="py-3 pr-2 pl-3 align-middle">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-5 w-5 shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <SkeletonLine className="h-[17px]" width="w-[130px]" />
                      <SkeletonLine className="h-[15px]" width="w-[274px]" />
                    </div>
                  </div>
                </td>
                <td className="py-3 pr-2 align-middle">
                  <Skeleton className="h-[19px] w-14" />
                </td>
                <td className="py-3 pr-2 align-middle">
                  <Skeleton className="h-2.5 w-9" />
                </td>
                <td className="py-3 pr-2 align-middle">
                  <Skeleton className="h-2.5 w-7" />
                </td>
                <td className="py-3 pr-3 align-middle">
                  <Skeleton className="h-2.5 w-16" />
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </TableFrame>
    </section>
  );
}
