import { AuthPage } from '../AuthPage';
import { redirectAwayFromAuth } from '@/server/page-auth';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await redirectAwayFromAuth('signup');
  return <AuthPage kind="signup" />;
}
