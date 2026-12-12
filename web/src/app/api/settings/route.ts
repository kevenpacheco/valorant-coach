import { getContext } from '@/server/context';
import { getSettings } from '@/server/handlers/settings';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => getSettings(request, getContext());
