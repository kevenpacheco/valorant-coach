import { getContext } from '@/server/context';
import { getMatches } from '@/server/handlers/matches';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => getMatches(request, getContext());
