import { createContext, type ReactNode, useContext } from 'react';

/**
 * L'espace dans lequel on navigue : l'app (connecté, modifiable) ou la démo publique
 * (lecture seule). Les écrans sont les mêmes, seuls la base d'API et les liens changent.
 */
export interface Space {
  readOnly: boolean;
  apiBase: string;
  projectPath: (pid: string) => string;
  docPath: (pid: string, docId: string) => string;
}

export const appSpace: Space = {
  readOnly: false,
  apiBase: '/api',
  projectPath: (pid) => `/app/p/${pid}`,
  docPath: (pid, docId) => `/app/p/${pid}/d/${docId}`,
};

export const demoSpace: Space = {
  readOnly: true,
  apiBase: '/api/demo',
  projectPath: () => '/demo',
  docPath: (_pid, docId) => `/demo/d/${docId}`,
};

const Ctx = createContext<Space>(appSpace);
export const SpaceProvider = ({ space, children }: { space: Space; children: ReactNode }) => (
  <Ctx.Provider value={space}>{children}</Ctx.Provider>
);
export const useSpace = () => useContext(Ctx);
