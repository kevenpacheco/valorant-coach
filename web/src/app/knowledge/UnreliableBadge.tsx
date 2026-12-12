import { CircleAlert } from 'lucide-react';
import { t } from '@/i18n';

/** Aula lida por um modelo mais fraco: ícone e texto, nunca só cor. */
export function UnreliableBadge() {
  return (
    <span className="flex items-center gap-1.5 text-xs leading-[17px] text-warn">
      <CircleAlert className="h-4 w-4 shrink-0" aria-hidden />
      {t('knowledge.agents.unreliable')}
    </span>
  );
}
