import {
  commentCreateSchema,
  commentUpdateSchema,
  contentSaveSchema,
  countWords,
  docToPlainText,
  documentCreateSchema,
  documentUpdateSchema,
  folderCreateSchema,
  folderUpdateSchema,
  nodeCreateSchema,
  nodeUpdateSchema,
  projectCreateSchema,
  projectUpdateSchema,
  storylineCreateSchema,
  storylineUpdateSchema,
  versionCreateSchema,
} from '@booky/shared';
import type { Prisma } from '@prisma/client';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { prisma } from '../db';
import { documentFor, folderFor, projectFor, type Viewer } from '../lib/access';
import { badRequest, forbidden, HttpError, notFound, parse } from '../lib/http';
import {
  assertFolderInProject,
  createProjectWithFolders,
  drawingPlainText,
  EMPTY_DOC,
  EMPTY_DRAWING,
  isInsideFolder,
  rootRoleOf,
  toCommentDTO,
  toDocumentDTO,
  toFolderDTO,
  toNodeDTO,
  toProjectDTO,
  toStorylineDTO,
  toSummaryDTO,
} from '../lib/projects';
import { createVersion, maybeAutoVersion, restoreVersion } from '../lib/versions';
import { checkChapterSave, createSnapshot, maybeSnapshot, recordRejected } from '../lib/writing';
import { requireUser } from '../plugins/auth';
import { seedStory } from '../seed/story';

type P<T> = FastifyRequest<{ Params: T }>;
const me = (req: FastifyRequest): Viewer => ({ mode: 'user', userId: requireUser(req) });
const json = (v: unknown) => v as Prisma.InputJsonValue;

export async function writeRoutes(app: FastifyInstance) {
  /* ---------- Projets ---------- */

  app.get('/projects', async (req) => {
    const userId = requireUser(req);
    const projects = await prisma.project.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: 'desc' },
    });
    const stats = await prisma.document.groupBy({
      by: ['projectId', 'kind'],
      where: { projectId: { in: projects.map((p) => p.id) } },
      _count: { _all: true },
      _sum: { wordCount: true },
    });
    return projects.map((p) => {
      const rows = stats.filter((s) => s.projectId === p.id);
      const chapters = rows.find((r) => r.kind === 'CHAPTER');
      return {
        ...toProjectDTO(p),
        counts: {
          chapters: chapters?._count._all ?? 0,
          notes: rows.find((r) => r.kind === 'NOTE')?._count._all ?? 0,
          words: chapters?._sum.wordCount ?? 0,
        },
      };
    });
  });

  app.post('/projects', async (req) => {
    const userId = requireUser(req);
    const input = parse(projectCreateSchema, req.body);
    const { project } = await prisma.$transaction((tx) =>
      createProjectWithFolders(tx, userId, input.title, input.description),
    );
    return toProjectDTO(project);
  });

  app.post('/projects/example', async (req) => {
    const userId = requireUser(req);
    const project = await prisma.$transaction((tx) => seedStory(tx, userId, { isDemo: false }), {
      timeout: 60_000,
    });
    return toProjectDTO(project);
  });

  app.patch('/projects/:pid', async (req: P<{ pid: string }>) => {
    const project = await projectFor(me(req), req.params.pid, true);
    const input = parse(projectUpdateSchema, req.body);
    return toProjectDTO(await prisma.project.update({ where: { id: project.id }, data: input }));
  });

  app.delete('/projects/:pid', async (req: P<{ pid: string }>) => {
    const project = await projectFor(me(req), req.params.pid, true);
    await prisma.project.delete({ where: { id: project.id } });
    return { ok: true };
  });

  /* ---------- Dossiers ---------- */

  app.post('/projects/:pid/folders', async (req: P<{ pid: string }>) => {
    const project = await projectFor(me(req), req.params.pid, true);
    const input = parse(folderCreateSchema, req.body);
    if (!input.parentId) throw badRequest('Un dossier se crée dans Chapitres, Recherches ou Personnages');
    await assertFolderInProject(prisma, project.id, input.parentId);
    const count = await prisma.folder.count({ where: { parentId: input.parentId } });
    const folder = await prisma.folder.create({
      data: { projectId: project.id, parentId: input.parentId, name: input.name, position: count },
    });
    return toFolderDTO(folder);
  });

  app.patch('/folders/:id', async (req: P<{ id: string }>) => {
    const { folder, project } = await folderFor(me(req), req.params.id, true);
    const input = parse(folderUpdateSchema, req.body);
    if (input.parentId !== undefined) {
      if (!folder.parentId) throw forbidden('Les dossiers principaux ne se déplacent pas');
      if (!input.parentId) throw badRequest('Destination invalide');
      await assertFolderInProject(prisma, project.id, input.parentId);
      if (await isInsideFolder(prisma, input.parentId, folder.id))
        throw badRequest('Un dossier ne peut pas aller dans lui-même');
      const [from, to] = await Promise.all([
        rootRoleOf(prisma, folder.id),
        rootRoleOf(prisma, input.parentId),
      ]);
      if (from !== to)
        throw forbidden('Un dossier reste dans sa section (Chapitres, Recherches ou Personnages)');
    }
    const updated = await prisma.folder.update({ where: { id: folder.id }, data: input });
    await prisma.project.update({ where: { id: project.id }, data: { updatedAt: new Date() } });
    return toFolderDTO(updated);
  });

  app.delete('/folders/:id', async (req: P<{ id: string }>) => {
    const { folder } = await folderFor(me(req), req.params.id, true);
    if (!folder.parentId) throw forbidden('Les dossiers principaux ne se suppriment pas');
    // Les documents des sous-dossiers sont supprimés avec eux.
    const ids: string[] = [folder.id];
    for (let i = 0; i < ids.length; i++) {
      const kids = await prisma.folder.findMany({ where: { parentId: ids[i] }, select: { id: true } });
      ids.push(...kids.map((k) => k.id));
    }
    await prisma.$transaction([
      prisma.document.deleteMany({ where: { folderId: { in: ids } } }),
      prisma.folder.delete({ where: { id: folder.id } }),
    ]);
    return { ok: true };
  });

  /* ---------- Documents ---------- */

  app.post('/projects/:pid/documents', async (req: P<{ pid: string }>) => {
    const project = await projectFor(me(req), req.params.pid, true);
    const input = parse(documentCreateSchema, req.body);
    await assertFolderInProject(prisma, project.id, input.folderId);
    const role = await rootRoleOf(prisma, input.folderId ?? null);
    if (role === 'CHAPTERS' && input.type === 'DRAWING') throw badRequest('Un chapitre est un texte');
    const kind = role === 'CHAPTERS' ? 'CHAPTER' : 'NOTE';
    const doc = await prisma.$transaction(async (tx) => {
      const count = await tx.document.count({
        where: { folderId: input.folderId ?? null, projectId: project.id },
      });
      const d = await tx.document.create({
        data: {
          projectId: project.id,
          folderId: input.folderId ?? null,
          title: input.title,
          type: input.type,
          kind,
          content: input.type === 'DRAWING' ? EMPTY_DRAWING : EMPTY_DOC,
          position: count,
        },
      });
      await createVersion(tx, d, 'INITIAL', 'Création');
      await tx.project.update({ where: { id: project.id }, data: { updatedAt: new Date() } });
      return d;
    });
    return toSummaryDTO(doc);
  });

  app.patch('/documents/:id', async (req: P<{ id: string }>) => {
    const { doc, project } = await documentFor(me(req), req.params.id, true);
    const input = parse(documentUpdateSchema, req.body);
    if (input.folderId !== undefined) {
      await assertFolderInProject(prisma, project.id, input.folderId);
      const role = await rootRoleOf(prisma, input.folderId);
      if (doc.kind === 'CHAPTER' && role !== 'CHAPTERS') throw forbidden('Un chapitre reste dans Chapitres');
      if (doc.kind === 'NOTE' && role === 'CHAPTERS')
        throw forbidden('Une note ne peut pas devenir un chapitre : les chapitres s’écrivent à la main');
    }
    const updated = await prisma.document.update({ where: { id: doc.id }, data: input });
    return toSummaryDTO(updated);
  });

  app.delete('/documents/:id', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(me(req), req.params.id, true);
    await prisma.document.delete({ where: { id: doc.id } });
    return { ok: true };
  });

  app.put('/documents/:id/content', { bodyLimit: 8 * 1024 * 1024 }, async (req: P<{ id: string }>) => {
    const { doc, project } = await documentFor(me(req), req.params.id, true);
    const input = parse(contentSaveSchema, req.body);
    if (input.rev !== doc.rev) {
      throw new HttpError(409, 'CONFLICT', 'Le document a été modifié ailleurs', { rev: doc.rev });
    }
    const now = new Date();

    if (doc.kind === 'CHAPTER') {
      let checked: Awaited<ReturnType<typeof checkChapterSave>>;
      try {
        checked = await checkChapterSave(
          doc,
          { content: input.content, ops: input.ops ?? [], blocked: input.blocked ?? [] },
          now,
        );
      } catch (e) {
        if (e instanceof HttpError && (e.code === 'PASTE_REJECTED' || e.code === 'TOO_FAST')) {
          await recordRejected(doc.id, 'INJECTION_BLOCKED', (e.details as { size?: number })?.size ?? 0);
        }
        throw e;
      }
      const updated = await prisma.$transaction(async (tx) => {
        for (const b of input.blocked ?? []) {
          await tx.writingEvent.create({
            data: { documentId: doc.id, kind: b.kind, size: b.size, ts: new Date(b.t) },
          });
        }
        if (checked.ops.length) {
          await tx.writingEvent.create({
            data: {
              documentId: doc.id,
              ts: now,
              kind: 'TYPING',
              ops: json(checked.ops),
              deleted: json(checked.deleted),
              charsAdded: checked.added,
              charsRemoved: checked.removed,
            },
          });
        }
        const d = await tx.document.update({
          where: { id: doc.id },
          data: {
            content: json(input.content),
            plainText: checked.plainText,
            wordCount: checked.wordCount,
            rev: { increment: 1 },
            lastWriteAt: checked.ops.length ? now : doc.lastWriteAt,
          },
        });
        await maybeSnapshot(tx, d, checked.plainText, now);
        await maybeAutoVersion(tx, d, now);
        await tx.project.update({ where: { id: project.id }, data: { updatedAt: now } });
        return d;
      });
      return { rev: updated.rev, wordCount: updated.wordCount, updatedAt: updated.updatedAt.toISOString() };
    }

    const plainText =
      doc.type === 'DRAWING' ? drawingPlainText(input.content) : docToPlainText(input.content);
    const updated = await prisma.$transaction(async (tx) => {
      const d = await tx.document.update({
        where: { id: doc.id },
        data: {
          content: json(input.content),
          plainText,
          wordCount: countWords(plainText),
          rev: { increment: 1 },
        },
      });
      await maybeAutoVersion(tx, d, now);
      await tx.project.update({ where: { id: project.id }, data: { updatedAt: now } });
      return d;
    });
    return { rev: updated.rev, wordCount: updated.wordCount, updatedAt: updated.updatedAt.toISOString() };
  });

  /* ---------- Versions ---------- */

  app.post('/documents/:id/versions', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(me(req), req.params.id, true);
    const { label } = parse(versionCreateSchema, req.body ?? {});
    const v = await prisma.$transaction((tx) => createVersion(tx, doc, 'MANUAL', label));
    return { id: v.id };
  });

  app.post('/documents/:id/versions/:vid/restore', async (req: P<{ id: string; vid: string }>) => {
    const { doc } = await documentFor(me(req), req.params.id, true);
    const updated = await restoreVersion(doc.id, req.params.vid);
    const node = await prisma.storyNode.findUnique({ where: { chapterDocId: doc.id }, select: { id: true } });
    if (updated.kind === 'CHAPTER') {
      await prisma.$transaction((tx) => createSnapshot(tx, doc.id, updated.plainText, new Date()));
    }
    return toDocumentDTO(updated, node?.id ?? null);
  });

  /** « Repartir de cette version » : un nouveau document, copie de la version choisie. */
  app.post('/documents/:id/versions/:vid/branch', async (req: P<{ id: string; vid: string }>) => {
    const { doc } = await documentFor(me(req), req.params.id, true);
    const v = await prisma.documentVersion.findFirst({ where: { id: req.params.vid, documentId: doc.id } });
    if (!v) throw notFound('Version introuvable');
    const created = await prisma.$transaction(async (tx) => {
      const d = await tx.document.create({
        data: {
          projectId: doc.projectId,
          folderId: doc.folderId,
          title: `${doc.title} (variante)`,
          type: doc.type,
          kind: doc.kind,
          content: json(v.content),
          plainText: v.plainText,
          wordCount: v.wordCount,
          position: doc.position + 1,
        },
      });
      if (d.kind === 'CHAPTER' && v.plainText) {
        // Le texte vient d'un chapitre déjà écrit à la main : on le note comme import.
        const now = new Date();
        await tx.writingEvent.create({
          data: {
            documentId: d.id,
            ts: now,
            kind: 'IMPORT',
            ops: json([{ t: now.getTime(), at: 0, del: 0, ins: v.plainText }]),
            charsAdded: v.plainText.length,
            size: v.plainText.length,
          },
        });
        await createSnapshot(tx, d.id, v.plainText, now);
      }
      await createVersion(tx, d, 'INITIAL', `Issue de « ${doc.title} »`);
      return d;
    });
    return toSummaryDTO(created);
  });

  app.post('/documents/:id/proof/flush', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(me(req), req.params.id, true);
    if (doc.kind !== 'CHAPTER') return { ok: true };
    await prisma.$transaction((tx) => createSnapshot(tx, doc.id, doc.plainText, new Date()));
    return { ok: true };
  });

  /* ---------- Commentaires ---------- */

  app.post('/documents/:id/comments', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(me(req), req.params.id, true);
    const input = parse(commentCreateSchema, req.body);
    const c = await prisma.comment.create({ data: { documentId: doc.id, ...input } });
    return toCommentDTO(c);
  });

  const commentFor = async (req: FastifyRequest, id: string) => {
    const c = await prisma.comment.findUnique({ where: { id } });
    if (!c) throw notFound('Commentaire introuvable');
    await documentFor(me(req), c.documentId, true);
    return c;
  };

  app.patch('/comments/:id', async (req: P<{ id: string }>) => {
    const c = await commentFor(req, req.params.id);
    const input = parse(commentUpdateSchema, req.body);
    return toCommentDTO(await prisma.comment.update({ where: { id: c.id }, data: input }));
  });

  app.delete('/comments/:id', async (req: P<{ id: string }>) => {
    const c = await commentFor(req, req.params.id);
    await prisma.comment.delete({ where: { id: c.id } });
    return { ok: true };
  });

  /* ---------- Graphe : lignes et scènes ---------- */

  app.post('/projects/:pid/storylines', async (req: P<{ pid: string }>) => {
    const project = await projectFor(me(req), req.params.pid, true);
    const input = parse(storylineCreateSchema, req.body);
    const count = await prisma.storyline.count({ where: { projectId: project.id } });
    return toStorylineDTO(
      await prisma.storyline.create({ data: { ...input, projectId: project.id, position: count } }),
    );
  });

  const storylineFor = async (req: FastifyRequest, id: string) => {
    const s = await prisma.storyline.findUnique({ where: { id } });
    if (!s) throw notFound('Ligne introuvable');
    await projectFor(me(req), s.projectId, true);
    return s;
  };

  app.patch('/storylines/:id', async (req: P<{ id: string }>) => {
    const s = await storylineFor(req, req.params.id);
    const input = parse(storylineUpdateSchema, req.body);
    return toStorylineDTO(await prisma.storyline.update({ where: { id: s.id }, data: input }));
  });

  app.delete('/storylines/:id', async (req: P<{ id: string }>) => {
    const s = await storylineFor(req, req.params.id);
    await prisma.$transaction(async (tx) => {
      await tx.storyline.delete({ where: { id: s.id } });
      // Une scène sans plus aucune ligne disparaît.
      await tx.storyNode.deleteMany({ where: { projectId: s.projectId, lanes: { none: {} } } });
    });
    return { ok: true };
  });

  const checkLanes = async (projectId: string, lanes: { storylineId: string }[]) => {
    const ids = [...new Set(lanes.map((l) => l.storylineId))];
    const n = await prisma.storyline.count({ where: { id: { in: ids }, projectId } });
    if (n !== ids.length || ids.length !== lanes.length) throw badRequest('Lignes invalides');
  };

  app.post('/projects/:pid/nodes', async (req: P<{ pid: string }>) => {
    const project = await projectFor(me(req), req.params.pid, true);
    const input = parse(nodeCreateSchema, req.body);
    await checkLanes(project.id, input.lanes);
    const node = await prisma.storyNode.create({
      data: {
        projectId: project.id,
        title: input.title,
        summary: input.summary,
        time: input.time,
        timeLabel: input.timeLabel,
        lanes: { create: input.lanes },
      },
      include: { lanes: true },
    });
    return toNodeDTO(node);
  });

  const nodeFor = async (req: FastifyRequest, id: string) => {
    const n = await prisma.storyNode.findUnique({ where: { id } });
    if (!n) throw notFound('Scène introuvable');
    const project = await projectFor(me(req), n.projectId, true);
    return { node: n, project };
  };

  app.patch('/nodes/:id', async (req: P<{ id: string }>) => {
    const { node, project } = await nodeFor(req, req.params.id);
    const { lanes, ...rest } = parse(nodeUpdateSchema, req.body);
    if (lanes) await checkLanes(project.id, lanes);
    const updated = await prisma.$transaction(async (tx) => {
      if (lanes) {
        await tx.storyNodeLane.deleteMany({ where: { nodeId: node.id } });
        await tx.storyNodeLane.createMany({ data: lanes.map((l) => ({ ...l, nodeId: node.id })) });
      }
      return tx.storyNode.update({ where: { id: node.id }, data: rest, include: { lanes: true } });
    });
    if (rest.title && updated.chapterDocId) {
      // Le titre du chapitre lié suit celui de la scène.
      await prisma.document.update({ where: { id: updated.chapterDocId }, data: { title: rest.title } });
    }
    return toNodeDTO(updated);
  });

  app.delete('/nodes/:id', async (req: P<{ id: string }>) => {
    const { node } = await nodeFor(req, req.params.id);
    await prisma.storyNode.delete({ where: { id: node.id } });
    return { ok: true };
  });

  app.post('/nodes/:id/chapter', async (req: P<{ id: string }>) => {
    const { node, project } = await nodeFor(req, req.params.id);
    if (node.chapterDocId) return { documentId: node.chapterDocId };
    const root = await prisma.folder.findFirst({
      where: { projectId: project.id, role: 'CHAPTERS', parentId: null },
    });
    const doc = await prisma.$transaction(async (tx) => {
      const count = await tx.document.count({ where: { folderId: root?.id ?? null } });
      const d = await tx.document.create({
        data: {
          projectId: project.id,
          folderId: root?.id ?? null,
          title: node.title,
          type: 'TEXT',
          kind: 'CHAPTER',
          content: EMPTY_DOC,
          position: count,
        },
      });
      await createVersion(tx, d, 'INITIAL', 'Création');
      await tx.storyNode.update({ where: { id: node.id }, data: { chapterDocId: d.id } });
      return d;
    });
    return { documentId: doc.id };
  });

  app.post('/nodes/:id/research', async (req: P<{ id: string }>) => {
    const { node, project } = await nodeFor(req, req.params.id);
    if (node.researchFolderId) {
      const exists = await prisma.folder.findUnique({ where: { id: node.researchFolderId } });
      if (exists) return { folderId: exists.id };
    }
    const root = await prisma.folder.findFirst({
      where: { projectId: project.id, role: 'RESEARCH', parentId: null },
    });
    if (!root) throw notFound('Dossier Recherches introuvable');
    const count = await prisma.folder.count({ where: { parentId: root.id } });
    const folder = await prisma.folder.create({
      data: { projectId: project.id, parentId: root.id, name: node.title, position: count },
    });
    await prisma.storyNode.update({ where: { id: node.id }, data: { researchFolderId: folder.id } });
    return { folderId: folder.id };
  });
}
