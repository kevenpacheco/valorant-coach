import { getContext } from '@/server/context';
import { getMatch } from '@/server/handlers/matches';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ matchId: string }> };

export const GET = async (request: Request, { params }: Params) => getMatch(request, getContext(), (await params).matchId);
