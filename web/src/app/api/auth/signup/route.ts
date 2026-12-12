import { getContext } from '@/server/context';
import { signup } from '@/server/handlers/auth';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => signup(request, getContext());
