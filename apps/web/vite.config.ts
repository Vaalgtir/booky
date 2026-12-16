import mdx from '@mdx-js/rollup';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** En développement, sert /config.js comme le fait nginx en production (CONTACT_EMAIL du .env racine). */
function runtimeConfig(): Plugin {
  return {
    name: 'booky-runtime-config',
    configureServer(server) {
      const env = loadEnv(server.config.mode, '../..', '');
      const config = { contactEmail: env.CONTACT_EMAIL ?? '' };
      server.middlewares.use('/config.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript');
        res.end(`window.BOOKY_CONFIG = ${JSON.stringify(config)};`);
      });
    },
  };
}

export default defineConfig({
  plugins: [
    { enforce: 'pre', ...mdx() },
    react({ include: /\.(mdx|tsx?)$/ }),
    tailwindcss(),
    runtimeConfig(),
  ],
  // Excalidraw est remonté à la racine de node_modules, où npm a placé un React 18 :
  // on force la copie unique de React 19 de l'app.
  resolve: { dedupe: ['react', 'react-dom'] },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  build: {
    chunkSizeWarningLimit: 3000,
  },
});
