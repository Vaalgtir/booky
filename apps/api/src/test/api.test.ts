import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../db';
import { verifyProof } from '../lib/writing';
import { ensureDemo } from '../seed/bootstrap';
import { type Client, docOf, getApp, login, newProject, typingOps } from './helpers';

const silent = { info() {}, warn() {}, error() {} } as never;

beforeAll(async () => {
  await getApp();
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('authentification et accès', () => {
  it('refuse sans session et avec un mauvais mot de passe', async () => {
    const a = await getApp();
    expect((await a.inject({ url: '/api/projects' })).statusCode).toBe(401);
    const r = await a.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'x@y.fr', password: 'no' },
    });
    expect(r.statusCode).toBe(401);
  });

  it('cache le projet d’un autre utilisateur', async () => {
    const alice = await login();
    const bob = await login();
    const p = await newProject(alice);
    expect((await bob.call('GET', `/api/projects/${p.id}/tree`)).status).toBe(404);
    expect((await bob.call('PATCH', `/api/projects/${p.id}`, { title: 'pirate' })).status).toBe(404);
  });
});

describe('comptes gérés par un super admin', () => {
  it('réserve la gestion des comptes aux super admins', async () => {
    const a = await getApp();
    expect((await a.inject({ url: '/api/admin/users' })).statusCode).toBe(401);
    const user = await login();
    expect((await user.call('GET', '/api/admin/users')).status).toBe(403);
    expect((await user.call('POST', '/api/admin/users', { email: 'z@test.fr' })).status).toBe(403);
    expect((await user.call('GET', '/api/auth/me')).body.isSuperAdmin).toBe(false);
  });

  it('crée un compte qui peut se connecter, puis réinitialise son mot de passe', async () => {
    const a = await getApp();
    const admin = await login({ superAdmin: true });
    expect((await admin.call('GET', '/api/auth/me')).body.isSuperAdmin).toBe(true);
    const email = `nouveau${Date.now()}@test.fr`;
    const created = await admin.call('POST', '/api/admin/users', {
      email: email.toUpperCase(),
      name: 'Nouveau',
    });
    expect(created.status).toBe(201);
    expect(created.body.user).toMatchObject({ email, name: 'Nouveau', isSuperAdmin: false, projects: 0 });
    expect(created.body.password.length).toBeGreaterThanOrEqual(12);
    expect((await admin.call('POST', '/api/admin/users', { email })).status).toBe(409);

    const signIn = (password: string) =>
      a.inject({ method: 'POST', url: '/api/auth/login', payload: { email, password } });
    expect((await signIn(created.body.password)).statusCode).toBe(200);

    const reset = await admin.call('POST', `/api/admin/users/${created.body.user.id}/password`);
    expect(reset.status).toBe(200);
    expect((await signIn(created.body.password)).statusCode).toBe(401);
    expect((await signIn(reset.body.password)).statusCode).toBe(200);

    const list = (await admin.call('GET', '/api/admin/users')).body as { email: string }[];
    expect(list.some((u) => u.email === email)).toBe(true);
    expect(list.some((u) => u.email === 'demo@booky.invalid')).toBe(false);
  });
});

describe('démo publique', () => {
  it('livre le projet d’exemple sans compte et refuse toute écriture', async () => {
    const a = await getApp();
    await ensureDemo(silent);
    const res = await a.inject({ url: '/api/demo/snapshot' });
    expect(res.statusCode).toBe(200);
    const snap = res.json();
    expect(snap.storylines.length).toBe(4);
    expect(snap.documents.some((d: { kind: string }) => d.kind === 'CHAPTER')).toBe(true);
    expect(snap.events.length).toBeGreaterThan(0);
    expect(snap.snapshots.length).toBeGreaterThan(0);
    // Rien ne s'écrit côté serveur pour la démo.
    const post = await a.inject({
      method: 'POST',
      url: `/api/demo/projects/${snap.project.id}/nodes`,
      payload: {},
    });
    expect(post.statusCode).toBe(403);
    const put = await a.inject({ method: 'PUT', url: '/api/demo/documents/x/content', payload: {} });
    expect(put.statusCode).toBe(403);
    // Même connecté, la démo n'est pas modifiable par les routes de l'app.
    const c = await login();
    expect((await c.call('PATCH', `/api/projects/${snap.project.id}`, { title: 'x' })).status).toBe(404);
  });

  it('a une preuve d’écriture valide pour ses chapitres', async () => {
    const a = await getApp();
    const demo = await ensureDemo(silent);
    const ch = await prisma.document.findFirstOrThrow({ where: { projectId: demo.id, kind: 'CHAPTER' } });
    expect((await verifyProof(ch)).ok).toBe(true);
    expect(a).toBeTruthy();
  });
});

describe('chapitres protégés', () => {
  let c: Client;
  let chapterId: string;
  let rev = 0;
  let text = '';

  const save = (ops: unknown[], content = docOf(text)) =>
    c.call('PUT', `/api/documents/${chapterId}/content`, { content, rev, ops });

  beforeAll(async () => {
    c = await login();
    const p = await newProject(c);
    const d = (
      await c.call('POST', `/api/projects/${p.id}/documents`, { title: 'Ch. 1', folderId: p.chapters })
    ).body;
    expect(d.kind).toBe('CHAPTER');
    chapterId = d.id;
  });

  it('accepte une frappe humaine', async () => {
    const typed = 'Le vent avait tourné dans la nuit.';
    const ops = typingOps(text, typed);
    text += typed;
    const r = await save(ops);
    expect(r.status).toBe(200);
    rev = r.body.rev;
  });

  it('refuse un collage', async () => {
    const pasted = 'Un long passage venu d’ailleurs, collé d’un seul coup dans le chapitre, sans frappe.';
    const r = await c.call('PUT', `/api/documents/${chapterId}/content`, {
      content: docOf(text + pasted),
      rev,
      ops: [{ t: Date.now(), at: text.length, del: 0, ins: pasted }],
    });
    expect(r.status).toBe(422);
    expect(r.body.error).toBe('PASTE_REJECTED');
  });

  it('refuse un texte qui ne correspond pas au journal', async () => {
    const r = await c.call('PUT', `/api/documents/${chapterId}/content`, {
      content: docOf(`${text} et autre chose`),
      rev,
      ops: [],
    });
    expect(r.status).toBe(409);
  });

  it('refuse une frappe trop rapide', async () => {
    const burst = 'x'.repeat(30).repeat(8);
    const ops = [];
    for (let i = 0; i < 8; i++)
      ops.push({ t: Date.now(), at: text.length + i * 30, del: 0, ins: 'x'.repeat(30) });
    const r = await c.call('PUT', `/api/documents/${chapterId}/content`, {
      content: docOf(text + burst),
      rev,
      ops,
    });
    expect(r.status).toBe(422);
    expect(r.body.error).toBe('TOO_FAST');
  });

  it('autorise le déplacement d’un passage déjà écrit', async () => {
    const sentence = ' Au matin, les bateaux cognaient les uns contre les autres.';
    // On attend un peu pour rester sous la vitesse maximale.
    await prisma.document.update({
      where: { id: chapterId },
      data: { lastWriteAt: new Date(Date.now() - 60_000) },
    });
    let r = await save(typingOps(text, sentence), docOf(text + sentence));
    text += sentence;
    expect(r.status).toBe(200);
    rev = r.body.rev;
    // Couper la phrase, la recoller au début.
    const cut = { t: Date.now(), at: text.length - sentence.length, del: sentence.length, ins: '' };
    const paste = { t: Date.now() + 1, at: 0, del: 0, ins: sentence.trim() };
    const moved = `${sentence.trim()}${text.slice(0, text.length - sentence.length)}`;
    r = await c.call('PUT', `/api/documents/${chapterId}/content`, {
      content: docOf(moved),
      rev,
      ops: [cut, paste],
    });
    expect(r.status).toBe(200);
    rev = r.body.rev;
    text = moved;
  });

  it('garde une preuve vérifiable, et détecte une falsification', async () => {
    await c.call('POST', `/api/documents/${chapterId}/proof/flush`);
    let v = (await c.call('GET', `/api/documents/${chapterId}/proof/verify`)).body;
    expect(v.ok).toBe(true);
    const proof = (await c.call('GET', `/api/documents/${chapterId}/proof`)).body;
    expect(proof.stats.blockedInjections).toBeGreaterThan(0);
    const snap = await prisma.writingSnapshot.findFirstOrThrow({
      where: { documentId: chapterId },
      orderBy: { seq: 'asc' },
    });
    await prisma.writingSnapshot.update({ where: { id: snap.id }, data: { plainText: 'falsifié' } });
    v = (await c.call('GET', `/api/documents/${chapterId}/proof/verify`)).body;
    expect(v.ok).toBe(false);
  });

  it('interdit de transformer une note en chapitre', async () => {
    const p = await newProject(c);
    const note = (
      await c.call('POST', `/api/projects/${p.id}/documents`, { title: 'Note', folderId: p.research })
    ).body;
    expect(note.kind).toBe('NOTE');
    const big = 'Un long texte collé librement dans une note de recherche, ce qui est autorisé.'.repeat(5);
    const ok = await c.call('PUT', `/api/documents/${note.id}/content`, { content: docOf(big), rev: 0 });
    expect(ok.status).toBe(200);
    const move = await c.call('PATCH', `/api/documents/${note.id}`, { folderId: p.chapters });
    expect(move.status).toBe(403);
  });
});

describe('versions', () => {
  it('restaure sans rien perdre', async () => {
    const c = await login();
    const p = await newProject(c);
    const d = (await c.call('POST', `/api/projects/${p.id}/documents`, { title: 'N', folderId: p.research }))
      .body;
    let r = await c.call('PUT', `/api/documents/${d.id}/content`, { content: docOf('première'), rev: 0 });
    const v1 = (await c.call('POST', `/api/documents/${d.id}/versions`, { label: 'Un' })).body;
    r = await c.call('PUT', `/api/documents/${d.id}/content`, {
      content: docOf('deuxième'),
      rev: r.body.rev,
    });
    expect(r.status).toBe(200);
    const restored = (await c.call('POST', `/api/documents/${d.id}/versions/${v1.id}/restore`)).body;
    expect(restored.plainText).toBe('première');
    const versions = (await c.call('GET', `/api/documents/${d.id}/versions`)).body;
    const head = versions.find((v: { isHead: boolean }) => v.isHead);
    expect(head.source).toBe('RESTORE');
    expect(head.parentId).toBe(v1.id);
    expect(versions.some((v: { plainText?: string; source: string }) => v.source === 'AUTO')).toBe(true);
    const branch = (await c.call('POST', `/api/documents/${d.id}/versions/${v1.id}/branch`)).body;
    expect(branch.title).toContain('variante');
  });

  it('refuse d’écraser une version plus récente', async () => {
    const c = await login();
    const p = await newProject(c);
    const d = (await c.call('POST', `/api/projects/${p.id}/documents`, { title: 'N', folderId: p.research }))
      .body;
    await c.call('PUT', `/api/documents/${d.id}/content`, { content: docOf('a'), rev: 0 });
    const r = await c.call('PUT', `/api/documents/${d.id}/content`, { content: docOf('b'), rev: 0 });
    expect(r.status).toBe(409);
  });
});

describe('graphe', () => {
  it('crée lignes, scènes partagées et chapitre lié', async () => {
    const c = await login();
    const p = await newProject(c);
    const a = (await c.call('POST', `/api/projects/${p.id}/storylines`, { name: 'A', color: '#2F6FDB' }))
      .body;
    const b = (await c.call('POST', `/api/projects/${p.id}/storylines`, { name: 'B', color: '#16A34A' }))
      .body;
    const node = (
      await c.call('POST', `/api/projects/${p.id}/nodes`, {
        title: 'Rencontre',
        time: 2,
        lanes: [
          { storylineId: a.id, action: 'arrive' },
          { storylineId: b.id, action: 'attend' },
        ],
      })
    ).body;
    expect(node.lanes).toHaveLength(2);
    const ch = (await c.call('POST', `/api/nodes/${node.id}/chapter`)).body;
    const doc = (await c.call('GET', `/api/documents/${ch.documentId}`)).body;
    expect(doc.kind).toBe('CHAPTER');
    expect(doc.storyNodeId).toBe(node.id);
    const again = (await c.call('POST', `/api/nodes/${node.id}/chapter`)).body;
    expect(again.documentId).toBe(ch.documentId);
    const research = (await c.call('POST', `/api/nodes/${node.id}/research`)).body;
    expect(research.folderId).toBeTruthy();
  });
});

describe('commentaires et mise en forme', () => {
  let c: Client;
  let other: Client;
  beforeAll(async () => {
    c = await login();
    other = await login();
  });

  it('commente un passage, le modifie, le résout et le supprime ; personne d’autre n’y touche', async () => {
    const p = await newProject(c);
    const doc = (
      await c.call('POST', `/api/projects/${p.id}/documents`, { title: 'N', folderId: p.research })
    ).body;
    const created = await c.call('POST', `/api/documents/${doc.id}/comments`, {
      body: ' À revoir ',
      quote: 'Il',
    });
    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({ body: 'À revoir', quote: 'Il', resolved: false });
    const id = created.body.id;
    expect((await c.call('POST', `/api/documents/${doc.id}/comments`, { body: '   ' })).status).toBe(400);
    expect((await other.call('GET', `/api/documents/${doc.id}/comments`)).status).toBe(404);
    expect((await other.call('PATCH', `/api/comments/${id}`, { body: 'pirate' })).status).toBe(404);
    expect((await other.call('DELETE', `/api/comments/${id}`)).status).toBe(404);
    const patched = await c.call('PATCH', `/api/comments/${id}`, { resolved: true, body: 'Revu' });
    expect(patched.body).toMatchObject({ resolved: true, body: 'Revu' });
    expect((await c.call('GET', `/api/documents/${doc.id}/comments`)).body).toHaveLength(1);
    expect((await c.call('DELETE', `/api/comments/${id}`)).status).toBe(200);
    expect((await c.call('GET', `/api/documents/${doc.id}/comments`)).body).toHaveLength(0);
  });

  it('accepte la mise en forme et les ancres de commentaire dans un chapitre sans toucher à la preuve', async () => {
    const p = await newProject(c);
    const ch = (await c.call('POST', `/api/projects/${p.id}/documents`, { title: 'C', folderId: p.chapters }))
      .body;
    const text = 'Il pleuvait sur Ys.';
    const typed = await c.call('PUT', `/api/documents/${ch.id}/content`, {
      content: docOf(text),
      rev: 0,
      ops: typingOps('', text),
    });
    expect(typed.status).toBe(200);
    const marked = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Il pleuvait',
              marks: [{ type: 'bold' }, { type: 'uppercase' }, { type: 'comment', attrs: { id: 'x' } }],
            },
            { type: 'text', text: ' sur Ys.', marks: [{ type: 'highlight', attrs: { color: '#ff0' } }] },
          ],
        },
      ],
    };
    const r = await c.call('PUT', `/api/documents/${ch.id}/content`, {
      content: marked,
      rev: typed.body.rev,
      ops: [],
    });
    expect(r.status).toBe(200);
    expect((await c.call('GET', `/api/documents/${ch.id}/proof/verify`)).body.ok).toBe(true);
  });
});
