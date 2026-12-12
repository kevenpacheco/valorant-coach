'use client';

import { BookOpen, Crosshair, Home, LogOut, Settings, UserRound, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { t, type MessageKey } from '@/i18n';
import { useAuthState, useLogout } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { Footer } from './Footer.tsx';
import { Logo } from './Logo.tsx';

const NAV: { to: string; label: MessageKey; icon: LucideIcon }[] = [
  { to: '/', label: 'nav.home', icon: Home },
  { to: '/analyses', label: 'nav.analyses', icon: Crosshair },
  { to: '/profile', label: 'nav.profile', icon: UserRound },
  { to: '/knowledge', label: 'nav.knowledge', icon: BookOpen },
  { to: '/settings', label: 'nav.settings', icon: Settings },
];

/** Ativo na própria rota ou, exceto o Início, em qualquer rota dentro dela. */
const matches = (pathname: string, to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(to + '/'));

export function Layout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isActive = (to: string) => matches(pathname, to);
  const { data } = useAuthState();
  const logout = useLogout();

  return (
    <div className="flex min-h-screen">
      {/* O fundo vai até o fim da página; o conteúdo da barra fica preso na janela. */}
      <aside className="w-60 shrink-0 bg-surface">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="flex px-5 py-6">
            <Logo />
          </div>
          <nav className="flex flex-1 flex-col gap-1 px-3">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                href={to}
                aria-current={isActive(to) ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 border-l-2 px-3 py-2.5 font-display text-sm font-medium uppercase tracking-wider transition-colors',
                  isActive(to) ? 'border-brand bg-raised text-bone' : 'border-transparent text-muted hover:bg-raised hover:text-bone',
                )}
              >
                <Icon className="h-6 w-6" aria-hidden />
                {t(label)}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col items-start gap-2 p-4">
            <p className="max-w-full truncate text-xs leading-[17px] text-muted" title={data?.user?.email}>
              {data?.user?.email}
            </p>
            <button
              type="button"
              onClick={() => logout.mutate()}
              className="flex items-center gap-2 text-sm text-muted hover:text-brand"
            >
              <LogOut className="h-6 w-6" aria-hidden />
              {t('common.logout')}
            </button>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-10 py-8">
        {/* Uma coluna de 960 px, com o rodapé logo depois do conteúdo. */}
        <div className="mx-auto flex max-w-[960px] flex-col gap-6">
          <main>
            {children}
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
