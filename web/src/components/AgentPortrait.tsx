import { useAgentIcon } from '@/assets/game';
import { cn } from '@/lib/utils';

export function AgentPortrait({ agent, className }: { agent: string; className?: string }) {
  const icon = useAgentIcon(agent);
  return (
    <span className={cn('block h-6 w-6 shrink-0 bg-raised', className)} title={agent}>
      {icon ? <img src={icon} alt={agent} className="h-full w-full" /> : <span className="sr-only">{agent}</span>}
    </span>
  );
}
