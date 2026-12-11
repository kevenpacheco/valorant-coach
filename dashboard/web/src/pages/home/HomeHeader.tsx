import { Link } from 'react-router';
import { useRankArt } from '@/assets/game';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/i18n';
import type { HomeOverview } from '@/lib/types';

function RiotAccountSummary({ account }: { account: NonNullable<HomeOverview['riotAccount']> }) {
  const art = useRankArt(account.rank?.tier);
  return (
    <div className="flex items-center gap-3">
      {account.rank && (art.icon ? <img src={art.icon} alt="" className="h-10 w-10" /> : <span className="h-10 w-10" />)}
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-semibold leading-[17px]">
          {account.name}#{account.tag}
        </p>
        {account.rank && (
          <p className="text-xs leading-[15px] text-muted">
            {account.rank.name} · {account.rank.rr} RR
          </p>
        )}
      </div>
    </div>
  );
}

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
