import type { Project } from '@prisma/client';
import { prisma } from '../db';
import { forbidden, notFound } from './http';

/**
 * Qui lit : un utilisateur connecté (ses propres projets) ou un visiteur de la démo
 * (uniquement le projet de démo, en lecture).
 */
export type Viewer = { mode: 'user'; userId: string } | { mode: 'demo' };

export async function projectFor(viewer: Viewer, projectId: string, write = false): Promise<Project> {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw notFound('Projet introuvable');
  if (viewer.mode === 'demo') {
    if (!project.isDemo) throw notFound('Projet introuvable');
    if (write) throw forbidden('La démo est en lecture seule');
    return project;
  }
  if (project.ownerId !== viewer.userId) throw notFound('Projet introuvable');
  if (write && project.isDemo) throw forbidden('La démo est en lecture seule');
  return project;
}

export async function documentFor(viewer: Viewer, documentId: string, write = false) {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) throw notFound('Document introuvable');
  const project = await projectFor(viewer, doc.projectId, write);
  return { doc, project };
}

export async function folderFor(viewer: Viewer, folderId: string, write = false) {
  const folder = await prisma.folder.findUnique({ where: { id: folderId } });
  if (!folder) throw notFound('Dossier introuvable');
  const project = await projectFor(viewer, folder.projectId, write);
  return { folder, project };
}
