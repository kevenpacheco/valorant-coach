import { getContext } from '@/server/context';
import { deleteApiKey, putApiKey } from '@/server/handlers/settings';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ provider: string }> };

export const PUT = async (request: Request, { params }: Params) =>
  putApiKey(request, getContext(), (await params).provider);
export const DELETE = async (request: Request, { params }: Params) =>
  deleteApiKey(request, getContext(), (await params).provider);
