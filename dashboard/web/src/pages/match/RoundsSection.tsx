import { t } from '@/i18n';
import { roundsLegend } from '@/lib/matches';
import type { MatchDetail } from '@/lib/types';
import { cn } from '@/lib/utils';
import { DataTable } from './DataTable.tsx';

/** Faixa com um quadrado por Round (letra e cor, nunca só cor), a legenda e a tabela das suas mortes. */
export function RoundsSection({ match }: { match: MatchDetail }) {
  const { rounds, roundDeaths: deaths } = match;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-medium leading-[33px]">{t('match.rounds.title')}</h2>
      <ol className="flex flex-wrap gap-1">
        {rounds.map(({ number, won }) => {
          const result = won ? 'win' : 'loss';
          return (
            <li
              key={number}
              aria-label={t('match.rounds.label', { number, result: t(`match.result.${result}`) })}
              className={cn('flex h-12 w-11 flex-col items-center justify-center', won ? 'bg-ok/10 text-ok' : 'bg-brand/10 text-brand')}
            >
              <span className="text-xs leading-[17px] text-muted">{number}</span>
              <span className="font-display text-base font-medium uppercase leading-[22px]">{t(`match.resultLetter.${result}`)}</span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs leading-[17px] text-muted">{roundsLegend(rounds, deaths, match.firstHalfSide)}</p>
      {deaths.length > 0 && (
        <DataTable
          caption={t('match.rounds.death')}
          columns={[
            { label: t('match.rounds.round'), width: '88px' },
            { label: t('match.rounds.time'), width: '96px' },
            { label: t('match.rounds.death') },
          ]}
          rows={deaths.map((death) => [`R${death.round}`, death.timestamp, death.description])}
        />
      )}
    </section>
  );
}
