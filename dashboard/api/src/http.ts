import type { FastifyReply } from 'fastify';
import type { ZodType } from 'zod';

/** Error body shared by every route: the web app translates `code`. */
export function sendError(reply: FastifyReply, status: number, code: string, extra: Record<string, unknown> = {}) {
  return reply.code(status).send({ error: { code, ...extra } });
}

export function parseBody<T>(schema: ZodType<T>, body: unknown, reply: FastifyReply): T | undefined {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  sendError(reply, 400, 'validation', {
    fields: result.error.issues.map((i) => ({ path: i.path.join('.'), code: i.code })),
  });
  return undefined;
}
