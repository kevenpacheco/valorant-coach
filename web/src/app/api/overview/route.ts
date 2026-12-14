import { getContext } from '@/server/context';
import { getOverview } from '@/server/handlers/matches';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => getOverview(request, getContext());
