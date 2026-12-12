import { t } from '@/i18n';
import type { MatchDetail } from '@/lib/types';
import { DataTable } from './DataTable.tsx';

export function AimSection({ aim }: { aim: NonNullable<MatchDetail['aim']> }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-medium leading-[33px]">{t('match.aim.title')}</h2>
      <p className="leading-[22px]">{aim.summary}</p>
      <DataTable
        caption={t('match.aim.title')}
        columns={[
          { label: t('match.aim.time'), width: '128px' },
          { label: t('match.aim.movement'), width: '176px' },
          { label: t('match.aim.height') },
        ]}
        rows={aim.duels.map((duel) => [duel.timestamp, t(`match.aim.${duel.movement}`), t(`match.aim.${duel.height}`)])}
      />
    </section>
  );
}
