import { Link } from 'react-router';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/i18n';

/** Lista vazia: o que falta e a ação que resolve. */
export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <section className="chamfer flex flex-col items-center gap-4 bg-surface px-6 py-16 text-center">
      <h2 className="text-2xl font-medium leading-[29px]">{title}</h2>
      <p className="text-sm leading-[17px] text-muted">{body}</p>
      <Link to="/analyses/new" className={buttonVariants()}>
        {t('common.newAnalysis')}
      </Link>
    </section>
  );
}
