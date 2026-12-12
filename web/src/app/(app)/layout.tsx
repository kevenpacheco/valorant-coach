import type { ReactNode } from 'react';
import { Layout } from '@/components/Layout';
import { requireSessionOrRedirect } from '@/server/page-auth';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  await requireSessionOrRedirect();
  return <Layout>{children}</Layout>;
}
