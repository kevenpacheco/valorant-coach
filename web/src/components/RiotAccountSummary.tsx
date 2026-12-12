import { useRankArt } from '@/assets/game';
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
