import { getContext } from '@/server/context';
import { login } from '@/server/handlers/auth';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => login(request, getContext());
