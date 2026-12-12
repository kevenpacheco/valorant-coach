import { sendError } from '@/server/http';

// Rota /api que não existe: 404 em JSON, em vez de cair no catch-all das telas.
const notFound = () => sendError(404, 'not_found');

export const dynamic = 'force-dynamic';
export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
