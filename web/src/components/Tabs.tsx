import { useRef, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  id: T;
  label: string;
}

export const tabButtonId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
export const tabPanelId = (prefix: string) => `${prefix}-panel`;

const LIST = 'flex gap-1';
const TAB = 'px-4 py-2.5 font-display text-sm font-medium uppercase leading-[19px] tracking-wider';

/** Abas no padrão dos Relatórios. Setas e Home/End trocam de aba; o painel da aba ativa tem `id={tabPanelId(prefix)}`. */
export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
  prefix,
}: {
  tabs: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
  label: string;
  prefix: string;
}) {
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = tabs.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[
      event.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    const id = tabs[next]!.id;
    onChange(id);
    buttons.current[id]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className={LIST}>
      {tabs.map(({ id, label: text }, index) => {
        const selected = id === active;
        return (
          <button
            key={id}
            ref={(element) => {
              buttons.current[id] = element;
            }}
            type="button"
            role="tab"
            id={tabButtonId(prefix, id)}
            aria-selected={selected}
            aria-controls={tabPanelId(prefix)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              TAB,
              'transition-colors',
              selected ? 'bg-raised text-bone' : 'text-muted hover:bg-raised hover:text-bone',
            )}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

/** As abas enquanto a página carrega: rótulos fixos, sem clique, a primeira marcada. */
export function TabsSkeleton({ labels }: { labels: string[] }) {
  return (
    <div className={LIST}>
      {labels.map((label, index) => (
        <span key={label} className={cn(TAB, index === 0 ? 'bg-raised text-bone' : 'text-muted')}>
          {label}
        </span>
      ))}
    </div>
  );
}
