import { AuthPage } from '../AuthPage';
import { redirectAwayFromAuth } from '@/server/page-auth';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await redirectAwayFromAuth('login');
  return <AuthPage kind="login" />;
}
