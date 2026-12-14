import { useRankArt } from '@/assets/game';
import { Skeleton, SkeletonLine } from '@/components/ui/skeleton';
import type { HomeOverview } from '@/lib/types';

/** Ícone do Rank, Riot ID e Rank com RR. Está no topo do Início e do Perfil. */
export function RiotAccountSummary({ account }: { account: NonNullable<HomeOverview['riotAccount']> }) {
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

export function RiotAccountSkeleton() {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className="h-10 w-10" />
      <div className="flex flex-col gap-0.5">
        <SkeletonLine className="h-[17px]" width="w-[70px]" />
        <SkeletonLine className="h-[15px]" width="w-[79px]" />
      </div>
    </div>
  );
}
