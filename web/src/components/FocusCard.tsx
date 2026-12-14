import { SkeletonLine } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import type { Focus } from '@/lib/types';

const CARD = 'chamfer flex flex-col gap-2 border-l-2 border-brand bg-surface py-6 pr-6 pl-[22px]';
const LABEL = 'text-sm font-medium leading-[19px] tracking-widest';

/** O Foco com o Treino logo abaixo. Um por tela. */
export function FocusCard({ focus }: { focus: Focus }) {
  return (
    <section className={CARD}>
      <h2 className={`${LABEL} text-brand`}>{t('focus.title')}</h2>
      <p className="font-display text-2xl font-medium uppercase leading-[33px] tracking-wide">{focus.title}</p>
      <p className="leading-[22px]">{focus.detail}</p>
      <h3 className={`${LABEL} text-muted`}>{t('focus.drill')}</h3>
      <p className="text-sm leading-[19px] text-muted">{focus.drill}</p>
    </section>
  );
}

export function FocusSkeleton() {
  return (
    <section className={CARD}>
      <h2 className={`${LABEL} text-brand`}>{t('focus.title')}</h2>
      <SkeletonLine className="h-[33px]" width="w-[96%]" />
      <SkeletonLine className="h-[22px]" width="w-[56%]" />
      <h3 className={`${LABEL} text-muted`}>{t('focus.drill')}</h3>
      <SkeletonLine className="h-[19px]" width="w-[68%]" />
    </section>
  );
}
