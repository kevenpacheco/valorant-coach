import { getContext } from '@/server/context';
import { getKnowledge } from '@/server/handlers/knowledge';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => getKnowledge(request, getContext());
