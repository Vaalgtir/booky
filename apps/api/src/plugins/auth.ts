import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import { prisma } from '../db';
import { env } from '../env';
import { HttpError } from '../lib/http';

export const SESSION_COOKIE = 'booky_session';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string | null;
  }
}

const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
/** Mot de passe aléatoire lisible (12 caractères base64url), affiché une seule fois. */
export function generatePassword() {
  return randomBytes(9).toString('base64url');
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(reply: FastifyReply, userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + env.sessionDays * 86_400_000);
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  reply.setCookie(SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    expires: expiresAt,
  });
}

export async function destroySession(req: FastifyRequest, reply: FastifyReply) {
  const token = req.cookies[SESSION_COOKIE];
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  reply.clearCookie(SESSION_COOKIE, { path: '/' });
}

/** Lit la session sur chaque requête (plugin non encapsulé : s'applique à toute l'app). */
export const authPlugin = fp(async (app: FastifyInstance) => {
  app.decorateRequest('userId', null);
  app.addHook('onRequest', async (req) => {
    const token = req.cookies[SESSION_COOKIE];
    if (!token) return;
    const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!session || session.expiresAt < new Date()) return;
    req.userId = session.userId;
  });
});

export function requireUser(req: FastifyRequest): string {
  if (!req.userId) throw new HttpError(401, 'UNAUTHENTICATED', 'Connexion requise');
  return req.userId;
}

/** Exige un super admin : 401 sans session, 403 pour un compte ordinaire. */
export async function requireSuperAdmin(req: FastifyRequest): Promise<string> {
  const userId = requireUser(req);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isSuperAdmin: true } });
  if (!user?.isSuperAdmin) throw new HttpError(403, 'FORBIDDEN', 'Réservé aux super admins');
  return userId;
}
