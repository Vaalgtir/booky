import type {
  CommentDTO,
  DocumentDTO,
  DocumentSummaryDTO,
  FolderDTO,
  ProjectDTO,
  StorylineDTO,
  StoryNodeDTO,
  VersionDTO,
} from '@booky/shared';
import type {
  Comment,
  Document,
  DocumentVersion,
  Folder,
  Prisma,
  Project,
  Storyline,
  StoryNode,
  StoryNodeLane,
} from '@prisma/client';
import { badRequest } from './http';

type Tx = Prisma.TransactionClient;

export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };
export const EMPTY_DRAWING = { elements: [], files: {} };

export async function createProjectWithFolders(
  tx: Tx,
  ownerId: string,
  title: string,
  description = '',
  isDemo = false,
) {
  const project = await tx.project.create({ data: { ownerId, title, description, isDemo } });
  const roots: [string, 'CHAPTERS' | 'RESEARCH' | 'CHARACTERS'][] = [
    ['Chapitres', 'CHAPTERS'],
    ['Recherches', 'RESEARCH'],
    ['Personnages', 'CHARACTERS'],
  ];
  const folders: Record<string, Folder> = {};
  for (const [i, [name, role]] of roots.entries()) {
    folders[role] = await tx.folder.create({ data: { projectId: project.id, name, role, position: i } });
  }
  return { project, folders };
}

/** Rôle racine (Chapitres, Recherches, Personnages) du dossier, en remontant l'arborescence. */
export async function rootRoleOf(tx: Tx, folderId: string | null): Promise<Folder['role']> {
  let id = folderId;
  for (let guard = 0; id && guard < 100; guard++) {
    const f = await tx.folder.findUnique({ where: { id } });
    if (!f) return 'NONE';
    if (!f.parentId) return f.role;
    id = f.parentId;
  }
  return 'NONE';
}

export async function isInsideFolder(tx: Tx, folderId: string, ancestorId: string) {
  let id: string | null = folderId;
  for (let guard = 0; id && guard < 100; guard++) {
    if (id === ancestorId) return true;
    const f: Folder | null = await tx.folder.findUnique({ where: { id } });
    id = f?.parentId ?? null;
  }
  return false;
}

export async function assertFolderInProject(tx: Tx, projectId: string, folderId: string | null | undefined) {
  if (!folderId) return;
  const f = await tx.folder.findUnique({ where: { id: folderId } });
  if (!f || f.projectId !== projectId) throw badRequest('Dossier invalide');
}

export function toProjectDTO(p: Project): ProjectDTO {
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    updatedAt: p.updatedAt.toISOString(),
    isDemo: p.isDemo,
  };
}

export function toFolderDTO(f: Folder): FolderDTO {
  return { id: f.id, parentId: f.parentId, name: f.name, role: f.role, position: f.position };
}

export function toSummaryDTO(d: Document): DocumentSummaryDTO {
  return {
    id: d.id,
    folderId: d.folderId,
    title: d.title,
    type: d.type,
    kind: d.kind,
    position: d.position,
    wordCount: d.wordCount,
    updatedAt: d.updatedAt.toISOString(),
  };
}

export function toDocumentDTO(d: Document, storyNodeId: string | null): DocumentDTO {
  return {
    ...toSummaryDTO(d),
    projectId: d.projectId,
    content: d.content,
    plainText: d.plainText,
    rev: d.rev,
    storyNodeId,
  };
}

export function toCommentDTO(c: Comment): CommentDTO {
  return {
    id: c.id,
    documentId: c.documentId,
    body: c.body,
    quote: c.quote,
    resolved: c.resolved,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export function toVersionDTO(v: DocumentVersion, headId: string | null): VersionDTO {
  return {
    id: v.id,
    parentId: v.parentId,
    label: v.label,
    source: v.source,
    wordCount: v.wordCount,
    createdAt: v.createdAt.toISOString(),
    isHead: v.id === headId,
  };
}

export function toStorylineDTO(s: Storyline): StorylineDTO {
  return { id: s.id, name: s.name, color: s.color, position: s.position, characterDocId: s.characterDocId };
}

export function toNodeDTO(n: StoryNode & { lanes: StoryNodeLane[] }): StoryNodeDTO {
  return {
    id: n.id,
    title: n.title,
    summary: n.summary,
    time: n.time,
    timeLabel: n.timeLabel,
    chapterDocId: n.chapterDocId,
    researchFolderId: n.researchFolderId,
    lanes: n.lanes.map((l) => ({ storylineId: l.storylineId, action: l.action })),
  };
}

/** Texte brut d'un schéma Excalidraw (textes des éléments), pour la recherche. */
export function drawingPlainText(content: unknown): string {
  const els =
    (content as { elements?: { type?: string; text?: string; isDeleted?: boolean }[] })?.elements ?? [];
  return els
    .filter((e) => e.type === 'text' && !e.isDeleted && e.text)
    .map((e) => e.text)
    .join('\n');
}
