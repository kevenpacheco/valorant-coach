import { Link } from 'react-router';
import { RiotAccountSummary } from '@/components/RiotAccountSummary';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/i18n';
import type { HomeOverview } from '@/lib/types';

export function HomeHeader({ account, showAction }: { account: HomeOverview['riotAccount']; showAction: boolean }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-medium">{t('home.title')}</h1>
        <p className="text-sm leading-[17px] text-muted">{t('home.subtitle')}</p>
      </div>
      <div className="flex items-center gap-6">
        {account && <RiotAccountSummary account={account} />}
        {showAction && (
          <Link to="/analyses/new" className={buttonVariants()}>
            {t('common.newAnalysis')}
          </Link>
        )}
      </div>
    </header>
  );
}
