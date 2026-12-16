import { type AdminUserDTO, type AdminUserPasswordDTO, adminUserCreateSchema } from '@booky/shared';
import type { User } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { prisma } from '../db';
import { HttpError, parse } from '../lib/http';
import { generatePassword, hashPassword, requireSuperAdmin } from '../plugins/auth';

type UserWithCount = User & { _count: { projects: number } };

const toAdminUserDTO = (u: UserWithCount): AdminUserDTO => ({
  id: u.id,
  email: u.email,
  name: u.name,
  isSuperAdmin: u.isSuperAdmin,
  createdAt: u.createdAt.toISOString(),
  projects: u._count.projects,
});

const withCount = { _count: { select: { projects: true } } } as const;

/** Gestion des comptes par un super admin : les inscriptions restent fermées. */
export async function adminRoutes(app: FastifyInstance) {
  app.get('/admin/users', async (req) => {
    await requireSuperAdmin(req);
    const users = await prisma.user.findMany({
      where: { isDemo: false },
      orderBy: { createdAt: 'asc' },
      include: withCount,
    });
    return users.map(toAdminUserDTO);
  });

  app.post('/admin/users', async (req, reply): Promise<AdminUserPasswordDTO> => {
    await requireSuperAdmin(req);
    const input = parse(adminUserCreateSchema, req.body);
    if (await prisma.user.findUnique({ where: { email: input.email } })) {
      throw new HttpError(409, 'EMAIL_TAKEN', 'Un compte existe déjà avec cet e-mail');
    }
    const password = generatePassword();
    const user = await prisma.user.create({
      data: { ...input, passwordHash: await hashPassword(password) },
      include: withCount,
    });
    reply.code(201);
    return { user: toAdminUserDTO(user), password };
  });

  app.post<{ Params: { id: string } }>(
    '/admin/users/:id/password',
    async (req): Promise<AdminUserPasswordDTO> => {
      await requireSuperAdmin(req);
      const target = await prisma.user.findUnique({ where: { id: req.params.id } });
      if (!target || target.isDemo) throw new HttpError(404, 'NOT_FOUND', 'Compte introuvable');
      const password = generatePassword();
      const user = await prisma.user.update({
        where: { id: target.id },
        data: { passwordHash: await hashPassword(password) },
        include: withCount,
      });
      // Les sessions ouvertes avec l'ancien mot de passe sont fermées.
      await prisma.session.deleteMany({ where: { userId: user.id } });
      return { user: toAdminUserDTO(user), password };
    },
  );
}
