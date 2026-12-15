import { createContext, type ReactNode, useContext } from 'react';

/**
 * L'espace dans lequel on navigue : l'app (connecté) ou la démo publique. Les écrans sont les
 * mêmes ; dans la démo, les appels à /api/demo sont traités dans le navigateur (src/demo),
 * donc tout se modifie sans que rien ne soit enregistré sur le serveur.
 */
export interface Space {
  /** Démo publique : bandeau, liens et barre latérale propres à la démo. */
  demo: boolean;
  /** Consultation seule (aucun écran ne l'utilise pour l'instant : prévu pour le mobile). */
  readOnly: boolean;
  apiBase: string;
  projectPath: (pid: string) => string;
  docPath: (pid: string, docId: string) => string;
}

export const appSpace: Space = {
  demo: false,
  readOnly: false,
  apiBase: '/api',
  projectPath: (pid) => `/app/p/${pid}`,
  docPath: (pid, docId) => `/app/p/${pid}/d/${docId}`,
};

export const demoSpace: Space = {
  demo: true,
  readOnly: false,
  apiBase: '/api/demo',
  projectPath: () => '/demo',
  docPath: (_pid, docId) => `/demo/d/${docId}`,
};

const Ctx = createContext<Space>(appSpace);
export const SpaceProvider = ({ space, children }: { space: Space; children: ReactNode }) => (
  <Ctx.Provider value={space}>{children}</Ctx.Provider>
);
export const useSpace = () => useContext(Ctx);
