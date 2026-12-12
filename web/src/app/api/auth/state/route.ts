import { getContext } from '@/server/context';
import { getState } from '@/server/handlers/auth';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => getState(request, getContext());
