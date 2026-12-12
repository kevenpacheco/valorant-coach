import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { AgentPortrait } from '@/components/AgentPortrait';
import { PrincipleTag } from '@/components/PrincipleTag';
import { t } from '@/i18n';
import { ROLES } from '@/lib/knowledge-parse';
import type { KnowledgeAgent } from '@/lib/types';
import { cn } from '@/lib/utils';
import { LessonLink } from './LessonLink.tsx';

function AgentButton({ agent, selected, onSelect }: { agent: KnowledgeAgent; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'relative flex items-center gap-3 px-3 py-1.5 text-left font-display text-sm font-medium uppercase leading-[19px] tracking-wider transition-colors focus-visible:outline-offset-[-2px]',
        selected ? 'bg-raised text-bone' : 'text-muted hover:bg-raised hover:text-bone',
      )}
    >
      {selected && <span className="absolute inset-y-0 left-0 w-0.5 bg-brand" aria-hidden />}
      <AgentPortrait agent={agent.name} className="h-8 w-8" />
      <span className="min-w-0 flex-1 truncate">{agent.name}</span>
      {agent.unreliable && (
        <>
          <CircleAlert className="h-4 w-4 shrink-0 text-warn" aria-hidden />
          <span className="sr-only">{t('knowledge.agents.unreliable')}</span>
        </>
      )}
    </button>
  );
}

function Checklist({ agent }: { agent: KnowledgeAgent }) {
  return (
    <section aria-labelledby="knowledge-checklist-title" className="flex min-w-0 flex-1 flex-col gap-1 bg-surface p-6">
      <h2 id="knowledge-checklist-title" className="text-lg font-medium leading-[22px]">
        {t('knowledge.agents.title', { agent: agent.name, role: agent.role })}
      </h2>
      <p className="text-sm leading-[19px] text-muted">{t('knowledge.agents.subtitle', { agent: agent.name })}</p>
      <ul className="flex flex-col gap-1">
        {agent.items.map((item) => (
          <li key={item.title} className="flex flex-col gap-1 border-t border-line pt-3.5 pb-2.5">
            <h3 className="font-sans text-sm font-semibold normal-case leading-[17px] tracking-normal">{item.title}</h3>
            {item.description && <p className="text-sm leading-[19px] text-muted">{item.description}</p>}
            {(item.principles.length > 0 || item.sources.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {item.principles.map((id) => (
                  <PrincipleTag key={id} id={id} />
                ))}
                {item.sources.map((source) => (
                  <LessonLink key={source.url} source={source} className="gap-1.5 text-xs leading-[17px]" iconClassName="h-3 w-3" />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** À esquerda os agentes com checklist, agrupados por papel; à direita o checklist do escolhido. */
export function AgentsTab({ agents }: { agents: KnowledgeAgent[] }) {
  const [selected, setSelected] = useState(agents[0]?.name);
  const agent = agents.find((entry) => entry.name === selected) ?? agents[0];
  if (!agent) return null;

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <nav aria-label={t('knowledge.agents.list')} className="flex w-full shrink-0 flex-col gap-1 md:w-60">
        {ROLES.map((role) => {
          const inRole = agents.filter((entry) => entry.role === role);
          if (inRole.length === 0) return null;
          return (
            <div key={role} className="flex flex-col gap-1">
              <p className="px-3 py-2 text-xs font-semibold uppercase leading-[15px] tracking-wider text-muted">{role}</p>
              {inRole.map((entry) => (
                <AgentButton key={entry.name} agent={entry} selected={entry.name === agent.name} onSelect={() => setSelected(entry.name)} />
              ))}
            </div>
          );
        })}
        {agents.some((entry) => entry.unreliable) && (
          <p className="flex items-center gap-2 p-3 text-xs leading-[17px] text-muted">
            <CircleAlert className="h-4 w-4 shrink-0 text-warn" aria-hidden />
            {t('knowledge.agents.legend')}
          </p>
        )}
        <p className="px-3 py-1 text-xs leading-[17px] text-muted">{t('knowledge.agents.others')}</p>
      </nav>
      <Checklist agent={agent} />
    </div>
  );
}
