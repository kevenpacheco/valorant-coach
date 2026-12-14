import type { ReactNode } from 'react';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';

/** Bloco no lugar de um dado que ainda não chegou. O tamanho vem do `className`. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block animate-pulse bg-line motion-reduce:animate-none', className)} />;
}

/** Linha de texto: a caixa tem a altura da linha real (para a página não pular) e a barra, 64% dela. */
export function SkeletonLine({ className, width }: { className: string; width: string }) {
  return (
    <span className={cn('flex items-center', className)}>
      <Skeleton className={cn('h-[64%] max-w-full', width)} />
    </span>
  );
}

/** A página enquanto carrega. O leitor de tela ouve "Carregando…", e os blocos ficam escondidos dele. */
export function PageSkeleton({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div aria-busy="true" className={cn('flex flex-col gap-6', className)}>
      <p role="status" className="sr-only">
        {t('common.loading')}
      </p>
      {children}
    </div>
  );
}
