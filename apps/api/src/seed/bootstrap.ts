import { randomBytes } from 'node:crypto';
import type { FastifyBaseLogger } from 'fastify';
import { prisma } from '../db';
import { env } from '../env';
import { hashPassword } from '../plugins/auth';
import { seedStory } from './story';

/** Crée le compte super admin décrit par ADMIN_EMAIL / ADMIN_PASSWORD s'il n'existe pas (pratique en local). */
export async function ensureAdmin(log: FastifyBaseLogger) {
  if (!env.adminEmail || !env.adminPassword) return;
  const email = env.adminEmail.trim().toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return;
  await prisma.user.create({
    data: {
      email,
      name: env.adminName,
      isSuperAdmin: true,
      passwordHash: await hashPassword(env.adminPassword),
    },
  });
  log.info({ email }, 'Compte admin créé');
}

export const DEMO_EMAIL = 'demo@booky.invalid';

/** Crée le projet de démo (livré tel quel par /api/demo/snapshot) s'il n'existe pas. */
export async function ensureDemo(log: FastifyBaseLogger) {
  const existing = await prisma.project.findFirst({ where: { isDemo: true } });
  if (existing) return existing;
  const user =
    (await prisma.user.findUnique({ where: { email: DEMO_EMAIL } })) ??
    (await prisma.user.create({
      data: {
        email: DEMO_EMAIL,
        name: 'Démo',
        isDemo: true,
        // Mot de passe aléatoire jamais communiqué, et la connexion d'un compte démo est refusée.
        passwordHash: await hashPassword(randomBytes(24).toString('hex')),
        onboardedAt: new Date(),
      },
    }));
  const project = await prisma.$transaction((tx) => seedStory(tx, user.id, { isDemo: true }), {
    timeout: 120_000,
  });
  log.info({ projectId: project.id }, 'Projet de démo créé');
  return project;
}
