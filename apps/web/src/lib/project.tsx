import { createContext, useContext } from 'react';

/** Ce que les pages d'un projet partagent avec sa mise en page (barre latérale). */
export interface ProjectContext {
  pid: string;
  /** Ouvre et montre un dossier dans l'explorateur de la barre latérale. */
  revealFolder: (folderId: string) => void;
  /** Masque la barre latérale et le bandeau (mode focus). */
  setImmersive: (on: boolean) => void;
}

export const ProjectCtx = createContext<ProjectContext | null>(null);

export function useProjectCtx() {
  const ctx = useContext(ProjectCtx);
  if (!ctx) throw new Error('useProjectCtx hors d’un projet');
  return ctx;
}
