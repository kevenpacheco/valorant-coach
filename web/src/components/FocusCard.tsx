import { t } from '@/i18n';
import type { Focus } from '@/lib/types';

/** O Foco com o Treino logo abaixo. Um por tela. */
export function FocusCard({ focus }: { focus: Focus }) {
  return (
    <section className="chamfer flex flex-col gap-2 border-l-2 border-brand bg-surface py-6 pr-6 pl-[22px]">
      <h2 className="text-sm font-medium leading-[19px] tracking-widest text-brand">{t('focus.title')}</h2>
      <p className="font-display text-2xl font-medium uppercase leading-[33px] tracking-wide">{focus.title}</p>
      <p className="leading-[22px]">{focus.detail}</p>
      <h3 className="text-sm font-medium leading-[19px] tracking-widest text-muted">{t('focus.drill')}</h3>
      <p className="text-sm leading-[19px] text-muted">{focus.drill}</p>
    </section>
  );
}
