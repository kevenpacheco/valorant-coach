import { AgentPortrait } from '@/components/AgentPortrait';
import { t } from '@/i18n';
import { agentRecords, type AgentRecord } from '@/lib/profile';
import type { MatchSummary } from '@/lib/types';

/** "3 Partidas · 2 V · 1 D". O empate só aparece quando houve. */
function recordText({ matches, wins, draws, losses }: AgentRecord) {
  const parts = [
    matches === 1 ? t('profile.agents.matchesOne') : t('profile.agents.matchesMany', { count: matches }),
    `${wins} ${t('match.resultLetter.win')}`,
    ...(draws > 0 ? [`${draws} ${t('match.resultLetter.draw')}`] : []),
    `${losses} ${t('match.resultLetter.loss')}`,
  ];
  return parts.join(' · ');
}

/** Um card por agente jogado, do mais jogado para o menos. */
export function AgentRecords({ matches }: { matches: MatchSummary[] }) {
  return (
    <ul aria-label={t('profile.agents.label')} className="grid grid-cols-3 gap-6">
      {agentRecords(matches).map((record) => (
        <li key={record.agent} className="chamfer flex min-w-0 items-center gap-3 bg-surface p-4">
          <AgentPortrait agent={record.agent} className="h-10 w-10" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-lg font-medium leading-[22px]">{record.agent}</h2>
            <p className="text-sm leading-[17px] text-muted">{recordText(record)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
