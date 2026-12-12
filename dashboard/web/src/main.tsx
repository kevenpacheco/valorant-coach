import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { t } from './i18n/index.ts';
import { APP_NAME } from './lib/app.ts';
import { ApiError } from './lib/api.ts';
import { authKey, useAuthState } from './lib/auth.ts';
import { AnalysesPage } from './pages/analyses/AnalysesPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { ComingSoon } from './pages/ComingSoon.tsx';
import { HomePage } from './pages/home/HomePage.tsx';
import { KnowledgePage } from './pages/knowledge/KnowledgePage.tsx';
import { MatchPage } from './pages/match/MatchPage.tsx';
import { ProfilePage } from './pages/profile/ProfilePage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import './index.css';

document.title = APP_NAME;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, error) => !(error instanceof ApiError && error.status < 500 && error.status > 0) && count < 2,
      refetchOnWindowFocus: false,
    },
    mutations: {
      // An expired session sends the user back to the login page.
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401 && error.code === 'unauthenticated') {
          queryClient.invalidateQueries({ queryKey: authKey });
        }
      },
    },
  },
});

/** Sends each visitor where they belong: sign-up (no owner yet), login, or the app. */
function Gate({ area, children }: { area: 'signup' | 'login' | 'app'; children: ReactNode }) {
  const { data, isPending, error } = useAuthState();
  if (isPending) return null;
  if (error) return <p className="p-10 text-brand">{t('errors.network')}</p>;

  const target = data.setupRequired ? 'signup' : data.user ? 'app' : 'login';
  if (target === area) return children;
  return <Navigate to={target === 'app' ? '/' : `/${target}`} replace />;
}

const router = createBrowserRouter([
  { path: '/signup', element: <Gate area="signup"><AuthPage kind="signup" /></Gate> },
  { path: '/login', element: <Gate area="login"><AuthPage kind="login" /></Gate> },
  {
    element: <Gate area="app"><Layout /></Gate>,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'analyses', element: <AnalysesPage /> },
      { path: 'analyses/new', element: <ComingSoon title="common.newAnalysis" step={2} /> },
      { path: 'analyses/:matchId', element: <MatchPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'knowledge', element: <KnowledgePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
