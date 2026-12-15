import type { GraphDTO, SearchHitDTO, TreeDTO, VersionFullDTO } from '@booky/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { prisma } from '../db';
import { documentFor, projectFor, type Viewer } from '../lib/access';
import { notFound } from '../lib/http';
import {
  toCommentDTO,
  toDocumentDTO,
  toFolderDTO,
  toNodeDTO,
  toProjectDTO,
  toStorylineDTO,
  toSummaryDTO,
  toVersionDTO,
} from '../lib/projects';
import { getProof, verifyProof } from '../lib/writing';

type P<T> = FastifyRequest<{ Params: T }>;

/** Routes de lecture de l'app (utilisateur connecté). */
export function registerReadRoutes(app: FastifyInstance, viewerOf: (req: FastifyRequest) => Viewer) {
  app.get('/projects/:pid', async (req: P<{ pid: string }>) => {
    const project = await projectFor(viewerOf(req), req.params.pid);
    return toProjectDTO(project);
  });

  app.get('/projects/:pid/tree', async (req: P<{ pid: string }>): Promise<TreeDTO> => {
    const project = await projectFor(viewerOf(req), req.params.pid);
    const [folders, documents] = await Promise.all([
      prisma.folder.findMany({
        where: { projectId: project.id },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      }),
      prisma.document.findMany({
        where: { projectId: project.id },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);
    return { folders: folders.map(toFolderDTO), documents: documents.map(toSummaryDTO) };
  });

  app.get('/projects/:pid/graph', async (req: P<{ pid: string }>): Promise<GraphDTO> => {
    const project = await projectFor(viewerOf(req), req.params.pid);
    const [storylines, nodes] = await Promise.all([
      prisma.storyline.findMany({ where: { projectId: project.id }, orderBy: { position: 'asc' } }),
      prisma.storyNode.findMany({
        where: { projectId: project.id },
        include: { lanes: true },
        orderBy: { time: 'asc' },
      }),
    ]);
    return { storylines: storylines.map(toStorylineDTO), nodes: nodes.map(toNodeDTO) };
  });

  app.get(
    '/projects/:pid/search',
    async (
      req: FastifyRequest<{ Params: { pid: string }; Querystring: { q?: string } }>,
    ): Promise<SearchHitDTO[]> => {
      const project = await projectFor(viewerOf(req), req.params.pid);
      const q = (req.query.q ?? '').trim();
      if (q.length < 2) return [];
      const docs = await prisma.document.findMany({
        where: {
          projectId: project.id,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { plainText: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 30,
        orderBy: { updatedAt: 'desc' },
      });
      return docs.map((d) => {
        const i = d.plainText.toLowerCase().indexOf(q.toLowerCase());
        const excerpt =
          i < 0
            ? d.plainText.slice(0, 120)
            : `${i > 40 ? '…' : ''}${d.plainText.slice(Math.max(0, i - 40), i + 80)}…`;
        return { id: d.id, title: d.title, kind: d.kind, type: d.type, folderId: d.folderId, excerpt };
      });
    },
  );

  app.get('/documents/:id', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(viewerOf(req), req.params.id);
    const node = await prisma.storyNode.findUnique({ where: { chapterDocId: doc.id }, select: { id: true } });
    return toDocumentDTO(doc, node?.id ?? null);
  });

  app.get('/documents/:id/versions', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(viewerOf(req), req.params.id);
    const versions = await prisma.documentVersion.findMany({
      where: { documentId: doc.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return versions.map((v) => toVersionDTO(v, doc.headVersionId));
  });

  app.get(
    '/documents/:id/versions/:vid',
    async (req: P<{ id: string; vid: string }>): Promise<VersionFullDTO> => {
      const { doc } = await documentFor(viewerOf(req), req.params.id);
      const v = await prisma.documentVersion.findFirst({ where: { id: req.params.vid, documentId: doc.id } });
      if (!v) throw notFound('Version introuvable');
      return { ...toVersionDTO(v, doc.headVersionId), content: v.content, plainText: v.plainText };
    },
  );

  app.get('/documents/:id/comments', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(viewerOf(req), req.params.id);
    const comments = await prisma.comment.findMany({
      where: { documentId: doc.id },
      orderBy: { createdAt: 'asc' },
    });
    return comments.map(toCommentDTO);
  });

  app.get('/documents/:id/proof', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(viewerOf(req), req.params.id);
    if (doc.kind !== 'CHAPTER') throw notFound('Pas de preuve d’écriture pour une note');
    return getProof(doc);
  });

  app.get('/documents/:id/proof/verify', async (req: P<{ id: string }>) => {
    const { doc } = await documentFor(viewerOf(req), req.params.id);
    if (doc.kind !== 'CHAPTER') throw notFound('Pas de preuve d’écriture pour une note');
    return verifyProof(doc);
  });
}
