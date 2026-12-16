import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyReply } from 'fastify';
import { prisma } from './db';
import { env } from './env';
import { sendError } from './lib/http';
import { trustedHops } from './lib/proxy';
import { authPlugin, requireUser } from './plugins/auth';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { demoRoutes } from './routes/demo';
import { registerReadRoutes } from './routes/read';
import { writeRoutes } from './routes/write';

export async function buildApp() {
  const app = Fastify({
    logger: env.isTest ? false : { level: 'info' },
    // Nombre de proxys de confiance (en production : Cloudflare → Traefik → nginx → api, soit 3).
    trustProxy: trustedHops(env.trustProxy),
    bodyLimit: 10 * 1024 * 1024,
  });
  app.setErrorHandler((err, _req, reply) => sendError(reply as unknown as FastifyReply, err));
  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  await app.register(authPlugin);

  app.get('/api/health', async () => {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true };
  });

  await app.register(
    async (api) => {
      await api.register(authRoutes);
      await api.register(adminRoutes);
      await api.register(writeRoutes);
      registerReadRoutes(api, (req) => ({ mode: 'user', userId: requireUser(req) }));
    },
    { prefix: '/api' },
  );
  await app.register(demoRoutes, { prefix: '/api/demo' });
  return app;
}
