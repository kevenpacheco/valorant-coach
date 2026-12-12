import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'ok'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'border-l-2 px-3 py-2 text-sm leading-[19px]',
        tone === 'error' ? 'border-brand bg-brand/10 text-bone' : 'border-ok bg-ok/10 text-bone',
      )}
    >
      {children}
    </p>
  );
}
