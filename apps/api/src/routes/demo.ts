import type { DemoSnapshot } from '@booky/shared';
import type { FastifyInstance } from 'fastify';
import { prisma } from '../db';
import { forbidden, notFound } from '../lib/http';
import { toCommentDTO, toNodeDTO, toProjectDTO } from '../lib/projects';
import { toSnapshotRecord } from '../lib/writing';

/**
 * Démo publique, sans compte. Le serveur ne fait que livrer le projet d'exemple en un bloc :
 * le navigateur le charge dans un état local et toutes les modifications y restent
 * (voir apps/web/src/demo). Aucune requête autre que GET n'est acceptée ici.
 */
export async function demoRoutes(app: FastifyInstance) {
  await app.register(import('@fastify/rate-limit'), { max: 60, timeWindow: '1 minute' });
  app.addHook('onRequest', async (req) => {
    if (req.method !== 'GET' && req.method !== 'HEAD')
      throw forbidden('La démo ne s’enregistre pas sur le serveur');
  });
  app.setNotFoundHandler((req, reply) => {
    const write = req.method !== 'GET' && req.method !== 'HEAD';
    reply.status(write ? 403 : 404).send({
      error: write ? 'FORBIDDEN' : 'NOT_FOUND',
      message: write ? 'La démo ne s’enregistre pas sur le serveur' : 'Introuvable',
    });
  });

  app.get('/snapshot', async (_req, reply): Promise<DemoSnapshot> => {
    const project = await prisma.project.findFirst({ where: { isDemo: true } });
    if (!project) throw notFound('Pas de démo disponible');
    const where = { projectId: project.id };
    const [folders, documents, storylines, nodes] = await Promise.all([
      prisma.folder.findMany({ where, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] }),
      prisma.document.findMany({ where, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] }),
      prisma.storyline.findMany({ where, orderBy: { position: 'asc' } }),
      prisma.storyNode.findMany({ where, include: { lanes: true }, orderBy: { time: 'asc' } }),
    ]);
    const docIds = { documentId: { in: documents.map((d) => d.id) } };
    const [versions, events, snapshots, comments] = await Promise.all([
      prisma.documentVersion.findMany({ where: docIds, orderBy: { createdAt: 'asc' } }),
      prisma.writingEvent.findMany({ where: docIds, orderBy: [{ ts: 'asc' }, { id: 'asc' }] }),
      prisma.writingSnapshot.findMany({ where: docIds, orderBy: { seq: 'asc' } }),
      prisma.comment.findMany({ where: docIds, orderBy: { createdAt: 'asc' } }),
    ]);
    reply.header('cache-control', 'no-store');
    return {
      project: toProjectDTO(project),
      folders: folders.map((f) => ({
        id: f.id,
        parentId: f.parentId,
        name: f.name,
        role: f.role,
        position: f.position,
      })),
      documents: documents.map((d) => ({
        id: d.id,
        folderId: d.folderId,
        title: d.title,
        type: d.type,
        kind: d.kind,
        position: d.position,
        content: d.content,
        plainText: d.plainText,
        wordCount: d.wordCount,
        rev: d.rev,
        headVersionId: d.headVersionId,
        lastWriteAt: d.lastWriteAt?.toISOString() ?? null,
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
      })),
      versions: versions.map((v) => ({
        id: v.id,
        documentId: v.documentId,
        parentId: v.parentId,
        label: v.label,
        source: v.source,
        content: v.content,
        plainText: v.plainText,
        wordCount: v.wordCount,
        createdAt: v.createdAt.toISOString(),
      })),
      storylines: storylines.map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color,
        position: s.position,
        characterDocId: s.characterDocId,
      })),
      nodes: nodes.map(toNodeDTO),
      events: events.map((e) => ({
        documentId: e.documentId,
        t: e.ts.getTime(),
        kind: e.kind,
        ops: (e.ops as never) ?? [],
        deleted: (e.deleted as string[] | null) ?? [],
        charsAdded: e.charsAdded,
        charsRemoved: e.charsRemoved,
        size: e.size,
      })),
      snapshots: snapshots.map((s) => ({ documentId: s.documentId, ...toSnapshotRecord(s) })),
      comments: comments.map(toCommentDTO),
    };
  });
}
