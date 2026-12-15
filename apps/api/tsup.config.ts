import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { server: 'src/server.ts', 'create-user': 'scripts/create-user.ts' },
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  // Le paquet partagé est en TypeScript : on l'embarque dans le bundle.
  noExternal: ['@booky/shared'],
});
