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
export async function login() {
  const a = await getApp();
  const email = `u${Date.now()}${n++}@test.fr`;
  await prisma.user.create({ data: { email, passwordHash: await hashPassword('secret') } });
  const res = await a.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { email, password: 'secret' },
  });
  const cookie = res.cookies.find((c) => c.name === 'booky_session')!;
  const headers = { cookie: `booky_session=${cookie.value}` };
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
