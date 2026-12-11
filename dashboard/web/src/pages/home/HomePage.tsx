import { Link } from 'react-router';
import { FocusCard } from '@/components/FocusCard';
import { Alert } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useHomeOverview } from '@/lib/home';
import { AnalysisBanner } from './AnalysisBanner.tsx';
import { HomeHeader } from './HomeHeader.tsx';
import { LastMatchCard, TopMistakeCard } from './Highlights.tsx';
import { RecentMatches } from './RecentMatches.tsx';

function EmptyState() {
  return (
    <section className="chamfer flex flex-col items-center gap-4 bg-surface px-6 py-16 text-center">
      <h2 className="text-2xl font-medium leading-[29px]">{t('home.empty.title')}</h2>
      <p className="text-sm leading-[17px] text-muted">{t('home.empty.body')}</p>
      <Link to="/analyses" className={buttonVariants()}>
        {t('home.newAnalysis')}
      </Link>
    </section>
  );
}

export function HomePage() {
  const { data, error, isPending } = useHomeOverview();

  if (isPending) return <p className="text-muted">{t('common.loading')}</p>;
  if (error) return <Alert>{errorText(error)}</Alert>;

  const lastMatch = data.recentMatches[0];

  return (
    <div className="flex flex-col gap-6">
      <HomeHeader account={data.riotAccount} showAction={lastMatch !== undefined} />
      {data.runningAnalysis && <AnalysisBanner analysis={data.runningAnalysis} />}
      {data.focus && <FocusCard focus={data.focus} />}
      {lastMatch ? (
        <>
          <div className="grid gap-6 xl:grid-cols-2">
            {data.topMistake && <TopMistakeCard mistake={data.topMistake} />}
            <LastMatchCard match={lastMatch} />
          </div>
          <RecentMatches matches={data.recentMatches} />
        </>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}
