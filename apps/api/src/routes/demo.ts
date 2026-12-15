import type { FastifyInstance } from 'fastify';
import { prisma } from '../db';
import { forbidden, notFound } from '../lib/http';
import { registerReadRoutes } from './read';

/**
 * Démo publique, sans compte. Seules les routes de lecture existent ici, et toute requête
 * autre que GET est refusée avant même le routage.
 */
export async function demoRoutes(app: FastifyInstance) {
  await app.register(import('@fastify/rate-limit'), { max: 300, timeWindow: '1 minute' });
  app.addHook('onRequest', async (req) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw forbidden('La démo est en lecture seule');
  });
  app.setNotFoundHandler((req, reply) => {
    const readOnly = req.method !== 'GET' && req.method !== 'HEAD';
    reply.status(readOnly ? 403 : 404).send({
      error: readOnly ? 'FORBIDDEN' : 'NOT_FOUND',
      message: readOnly ? 'La démo est en lecture seule' : 'Introuvable',
    });
  });
  app.get('/project', async () => {
    const project = await prisma.project.findFirst({ where: { isDemo: true }, select: { id: true } });
    if (!project) throw notFound('Pas de démo disponible');
    return project;
  });
  registerReadRoutes(app, () => ({ mode: 'demo' }));
}
