import { loginSchema, prefsSchema, type UserDTO } from '@booky/shared';
import type { User } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { prisma } from '../db';
import { HttpError, parse } from '../lib/http';
import { createSession, destroySession, requireUser, verifyPassword } from '../plugins/auth';

export function toUserDTO(u: User): UserDTO {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    isSuperAdmin: u.isSuperAdmin,
    onboardedAt: u.onboardedAt?.toISOString() ?? null,
    prefs: (u.prefs as UserDTO['prefs']) ?? {},
  };
}

export async function authRoutes(app: FastifyInstance) {
  app.post(
    '/auth/login',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const { email, password } = parse(loginSchema, req.body);
      const user = await prisma.user.findUnique({ where: { email } });
      const ok = user && !user.isDemo && (await verifyPassword(password, user.passwordHash));
      if (!user || !ok) throw new HttpError(401, 'BAD_CREDENTIALS', 'E-mail ou mot de passe incorrect');
      await createSession(reply, user.id);
      return toUserDTO(user);
    },
  );

  app.post('/auth/logout', async (req, reply) => {
    await destroySession(req, reply);
    return { ok: true };
  });

  app.get('/auth/me', async (req) => {
    const userId = requireUser(req);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return toUserDTO(user);
  });

  app.patch('/me/prefs', async (req) => {
    const userId = requireUser(req);
    const patch = parse(prefsSchema, req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const prefs = { ...((user.prefs as object) ?? {}), ...patch };
    return toUserDTO(await prisma.user.update({ where: { id: userId }, data: { prefs } }));
  });

  app.post('/me/onboarded', async (req) => {
    const userId = requireUser(req);
    return toUserDTO(await prisma.user.update({ where: { id: userId }, data: { onboardedAt: new Date() } }));
  });

  app.post('/me/onboarding/reset', async (req) => {
    const userId = requireUser(req);
    return toUserDTO(await prisma.user.update({ where: { id: userId }, data: { onboardedAt: null } }));
  });
}
