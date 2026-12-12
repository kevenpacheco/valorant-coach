import { getContext } from '@/server/context';
import { logout } from '@/server/handlers/auth';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => logout(request, getContext());
