import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { t } from '@/i18n';
import { api } from '@/lib/api';
import { missingSetup, SETUP_FIELD, type SetupIssue } from '@/lib/setup';
import type { Settings } from '@/lib/types';

/** O que falta para o painel buscar as Partidas, cada item com o link para o campo nas Configurações. */
export function SetupNotice({ issue }: { issue: SetupIssue }) {
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => api<Settings>('GET', '/api/settings') });
  if (settings.isPending) return null;

  return (
    <section role="alert" className="chamfer flex flex-col gap-3 border-l-2 border-warn bg-surface py-6 pr-6 pl-[22px]">
      <h2 className="text-sm font-medium leading-[17px] tracking-widest text-warn">{t('setup.title')}</h2>
      <p className="font-display text-lg font-medium uppercase leading-[22px]">{t('setup.heading')}</p>
      <ul className="flex flex-col gap-3">
        {missingSetup(issue, settings.data).map((item) => {
          const field = SETUP_FIELD[item];
          return (
            <li key={item} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm leading-[17px]">
              {t(`setup.issues.${item}.text`)}
              {field && (
                <Link href={`/settings#${field}`} className="flex shrink-0 items-center gap-2 font-semibold hover:text-brand">
                  {t(`setup.issues.${item}.action`)}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
