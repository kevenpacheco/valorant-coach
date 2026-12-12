import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';
import { APP_NAME } from '@/lib/app';
import { getContext } from '@/server/context';
import { hasUsers } from '@/server/handlers/auth';
import { currentUserFromCookies } from '@/server/session-cookie';
import { Providers } from './providers.tsx';
import './globals.css';

export const metadata: Metadata = {
  title: APP_NAME,
  icons: { icon: '/logo.svg' },
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: ReactNode }) {
  // O estado de login já vai pronto do servidor: sem tela em branco enquanto o navegador pergunta.
  const initialAuth = { setupRequired: !(await hasUsers(getContext())), user: await currentUserFromCookies() };
  return (
    <html lang="pt-BR">
      <body>
        <Providers initialAuth={initialAuth}>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
