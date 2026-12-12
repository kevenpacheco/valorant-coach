import { getContext } from '@/server/context';
import { putRiotAccount } from '@/server/handlers/settings';

export const dynamic = 'force-dynamic';
export const PUT = (request: Request) => putRiotAccount(request, getContext());
