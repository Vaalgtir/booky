import { createHash, randomBytes } from 'node:crypto';
import { plainTextToDoc, type TextOp } from '@booky/shared';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app';
import { prisma } from '../db';
import { hashPassword } from '../plugins/auth';

let app: FastifyInstance | null = null;
export async function getApp() {
  if (!app) {
    app = await buildApp();
    await app.ready();
  }
  return app;
}

let n = 0;
export async function login({ superAdmin = false } = {}) {
  const a = await getApp();
  const email = `u${Date.now()}${n++}@test.fr`;
  const user = await prisma.user.create({
    data: { email, isSuperAdmin: superAdmin, passwordHash: await hashPassword('secret') },
  });
  // Session ouverte directement en base : la route de connexion est limitée à 10 essais par minute.
  const token = randomBytes(32).toString('base64url');
  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + 86_400_000),
    },
  });
  const headers = { cookie: `booky_session=${token}` };
  const call = async (method: string, url: string, payload?: unknown) => {
    const r = await a.inject({ method: method as 'GET', url, payload: payload as object, headers });
    return { status: r.statusCode, body: r.body ? r.json() : null };
  };
  return { email, call };
}

export type Client = Awaited<ReturnType<typeof login>>;

export async function newProject(c: Client) {
  const p = (await c.call('POST', '/api/projects', { title: 'Test' })).body;
  const tree = (await c.call('GET', `/api/projects/${p.id}/tree`)).body;
  const role = (r: string) => tree.folders.find((f: { role: string }) => f.role === r).id;
  return { id: p.id as string, chapters: role('CHAPTERS'), research: role('RESEARCH') };
}

/** Tape `text` caractère par caractère, à la fin du texte existant. */
export function typingOps(base: string, text: string, t0 = Date.now() - text.length * 150): TextOp[] {
  return [...text].map((ch, i) => ({ t: t0 + i * 150, at: base.length + i, del: 0, ins: ch }));
}

export const docOf = (text: string) => plainTextToDoc(text);
