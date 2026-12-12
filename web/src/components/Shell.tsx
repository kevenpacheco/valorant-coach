'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuthState } from '@/lib/auth';
import { Layout } from './Layout.tsx';

const PUBLIC_PATHS = ['/login', '/signup'];

/** Barra lateral só para quem está logado. Login e cadastro ficam sem ela. */
export function Shell({ children }: { children: ReactNode }) {
  const { data } = useAuthState();
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = PUBLIC_PATHS.includes(pathname);
  const user = data?.user ?? null;

  // Sessão expirada no meio do uso: o proxy só barra a próxima navegação de página.
  useEffect(() => {
    if (data && !data.user && !isPublic) router.replace(data.setupRequired ? '/signup' : '/login');
  }, [data, isPublic, router]);

  if (user) return isPublic ? null : <Layout>{children}</Layout>;
  return isPublic ? children : null;
}
