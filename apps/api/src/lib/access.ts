import type { Project } from '@prisma/client';
import { prisma } from '../db';
import { forbidden, notFound } from './http';

/**
 * Qui lit : un utilisateur connecté, sur ses propres projets. La démo publique ne passe pas
 * par ici : le serveur la livre en un bloc et le navigateur la modifie localement.
 */
export type Viewer = { mode: 'user'; userId: string };

export async function projectFor(viewer: Viewer, projectId: string, write = false): Promise<Project> {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw notFound('Projet introuvable');
  if (project.ownerId !== viewer.userId) throw notFound('Projet introuvable');
  if (write && project.isDemo) throw forbidden('Le projet de démo ne se modifie pas sur le serveur');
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
