import { getContext } from '@/server/context';
import { putGeminiModels } from '@/server/handlers/settings';

export const dynamic = 'force-dynamic';
export const PUT = (request: Request) => putGeminiModels(request, getContext());
