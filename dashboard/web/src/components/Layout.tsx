import { BookOpen, Crosshair, Home, LogOut, Settings, UserRound, type LucideIcon } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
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

export function Layout() {
  const { data } = useAuthState();
  const logout = useLogout();

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-surface">
        <div className="flex px-5 py-6">
          <Logo />
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 border-l-2 px-3 py-2.5 font-display text-sm uppercase tracking-wider transition-colors',
                  isActive ? 'border-brand bg-raised text-bone' : 'border-transparent text-muted hover:bg-raised hover:text-bone',
                )
              }
            >
              <Icon className="h-4 w-4" aria-hidden />
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-4">
          <p className="mb-2 truncate text-xs text-muted" title={data?.user?.email}>
            {data?.user?.email}
          </p>
          <button
            type="button"
            onClick={() => logout.mutate()}
            className="flex items-center gap-2 text-sm text-muted hover:text-brand"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {t('common.logout')}
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 px-10 py-8">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
