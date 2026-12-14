import { getContext } from '@/server/context';
import { getProfile } from '@/server/handlers/matches';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => getProfile(request, getContext());
