import { getContext } from '@/server/context';
import { runDiagnostics } from '@/server/handlers/diagnostics';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => runDiagnostics(request, getContext());
