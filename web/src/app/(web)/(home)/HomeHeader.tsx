import Link from 'next/link';
import { PageTitle } from '@/components/PageTitle';
import { RiotAccountSkeleton, RiotAccountSummary } from '@/components/RiotAccountSummary';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { t } from '@/i18n';
import type { HomeOverview } from '@/lib/types';

export function HomeHeader({ account, showAction }: { account: HomeOverview['riotAccount']; showAction: boolean }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <PageTitle title={t('home.title')} subtitle={t('home.subtitle')} />
      <div className="flex items-center gap-6">
        {account && <RiotAccountSummary account={account} />}
        {showAction && (
          <Link href="/analyses/new" className={buttonVariants()}>
            {t('common.newAnalysis')}
          </Link>
        )}
      </div>
    </header>
  );
}

export function HomeHeaderSkeleton() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <PageTitle title={t('home.title')} subtitle={t('home.subtitle')} />
      <div className="flex items-center gap-6">
        <RiotAccountSkeleton />
        <Skeleton className="chamfer-sm h-10 w-[127px]" />
      </div>
    </header>
  );
}
