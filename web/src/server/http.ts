import type { ZodType } from 'zod';

export const json = (body: unknown, status = 200, headers?: HeadersInit) => Response.json(body, { status, headers });

export const noContent = () => new Response(null, { status: 204 });

/** Error body shared by every route: the web app translates `code`. */
export function sendError(status: number, code: string, extra: Record<string, unknown> = {}) {
  return json({ error: { code, ...extra } }, status);
}

/** The validated body, or the 400 response to send back. */
export async function parseBody<T>(schema: ZodType<T>, request: Request): Promise<T | Response> {
  const result = schema.safeParse(await request.json().catch(() => undefined));
  if (result.success) return result.data;
  return sendError(400, 'validation', {
    fields: result.error.issues.map((i) => ({ path: i.path.join('.'), code: i.code })),
  });
}

export function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export interface CookieOptions {
  maxAge: number;
  secure: boolean;
}

export function sessionCookieHeader(name: string, value: string, { maxAge, secure }: CookieOptions) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export const clearCookieHeader = (name: string) => `${name}=; Path=/; Max-Age=0`;
