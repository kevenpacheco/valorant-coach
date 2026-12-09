import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import type { Db } from './db/client.ts';
import { findSessionUser, SESSION_COOKIE } from './lib/sessions.ts';
import { sendError } from './http.ts';
import { authRoutes } from './routes/auth.ts';
import { diagnosticsRoutes } from './routes/diagnostics.ts';
import { settingsRoutes } from './routes/settings.ts';

export interface AppOptions {
  db: Db;
  secretKey: Buffer;
  recordingsFolder: string;
  secureCookies: boolean;
  logger?: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  role: 'owner' | 'member';
}

declare module 'fastify' {
  interface FastifyInstance {
    ctx: AppOptions;
    requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

export async function buildApp(options: AppOptions) {
  const app = Fastify({ logger: options.logger ?? false });
  app.decorate('ctx', options);
  app.decorateRequest('user', null);

  await app.register(cookie);
  await app.register(rateLimit, { global: false });

  app.addHook('onRequest', async (request) => {
    const token = request.cookies[SESSION_COOKIE];
    request.user = token ? await findSessionUser(options.db, token) : null;
  });

  app.decorate('requireUser', async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) return sendError(reply, 401, 'unauthenticated');
  });

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(settingsRoutes, { prefix: '/api/settings' });
  await app.register(diagnosticsRoutes, { prefix: '/api/diagnostics' });

  app.get('/api/health', async () => ({ ok: true }));

  return app;
}
