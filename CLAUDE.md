# Booky

Plateforme d'écriture de livre. Tout le produit (textes, commits, interface) est en français. Lancement, commandes et organisation : voir `README.md`.

## Stack

- npm workspaces : `packages/shared` (TypeScript consommé tel quel, Zod 4), `apps/api` (Fastify 5, Prisma 6, Postgres 17), `apps/web` (React 19, Vite 7, react-router 7, TanStack Query 5, Tailwind 4, TipTap 3, Excalidraw).
- Front et back séparés, pas de Next.js. Biome pour le lint et le format.
- Le front n'appelle l'API que via `/api` (proxy Vite en dev, nginx en Docker) : même origine, cookie de session httpOnly.
- Production : images construites par GitHub Actions (`.github/workflows/ci-deploy.yml`), publiées sur ghcr.io et tirées par Coolify (`deploy/docker-compose.yml`, `deploy/README.md`). Rien n'est construit sur le serveur.

## Règles produit à ne pas casser

- **Chapitres écrits à la main.** Un document `kind = CHAPTER` refuse le collage externe et les insertions massives (`apps/web/src/features/editor/chapterGuard.ts`). Le client envoie le journal de frappe (`ops`) ; l'API le rejoue et refuse tout écart, toute insertion de plus de 40 caractères absente du texte ou des suppressions récentes, et toute vitesse non humaine (`apps/api/src/lib/writing.ts`, `packages/shared/src/writing.ts`). Les notes (`NOTE`) acceptent le collage. Une note ne peut pas devenir un chapitre.
- **Chaîne d'instantanés.** `WritingSnapshot` : un instantané par minute au plus, diff compact (`diffWordsWithSpace`, sans perte : `diffWords` perd des espaces) et empreinte SHA-256 chaînée. Toute écriture dans la chaîne passe par `lockChain` (verrou Postgres par document). `/proof/verify` doit rester `ok`.
- **Démo modifiable, jamais enregistrée.** Le serveur n'expose que `GET /api/demo/snapshot` (le projet `isDemo` en un bloc, créé au démarrage par `apps/api/src/seed`) et refuse tout le reste en 403. Côté front, `request()` (`apps/web/src/lib/api.ts`) intercepte tout `/api/demo/*` et le traite dans `apps/web/src/demo/backend.ts`, un backend en mémoire (persisté en sessionStorage pour l'onglet) qui reproduit les routes et les règles de l'API. Toute nouvelle route de l'API utilisée par le front doit y être ajoutée, et les appels du front passent par `useSpace().apiBase`, jamais par `/api` en dur. La logique de preuve commune vit dans `packages/shared/src/proof.ts`.
- **Mise en forme et commentaires = marques.** Le menu de sélection (`features/editor/SelectionMenu.tsx`) et les commentaires n'ajoutent que des marques TipTap (`features/editor/marks.ts`) : majuscules en `text-transform`, ancre `comment` avec l'id du commentaire. Le texte brut ne change pas, donc la preuve d'écriture non plus. Le corps des commentaires vit dans la table `Comment`.
- **Navigation par projet.** `routes/ProjectLayout.tsx` porte la barre latérale (sections + explorateur, redimensionnable) et reste montée entre les pages du projet (tableau de bord, vue graphique, recherche, document) : ne pas remettre d'explorateur dans les pages elles-mêmes.
- **Versions** : arbre via `parentId` ; restaurer crée une version RESTORE, « repartir de » crée un nouveau document. Rien n'est effacé.
- Pas d'inscription : comptes créés par un super admin (`User.isSuperAdmin`, page `/app/comptes`, routes `/api/admin/*`) ou par `create-user [--super-admin]`. La landing renvoie vers un mailto.
- **Projet open source (MIT), dépôt public** : aucune donnée personnelle ni secret dans le code. Ce qui dépend de l'instance passe par l'environnement ; côté front, au démarrage du conteneur web via `/config.js` (`apps/web/nginx.conf.template`, plugin Vite en dev, lu par `lib/contact.ts`), jamais au build : les images publiées sont communes à tous.

## Tests

- `npm test -w @booky/api` tourne sur la base `booky_test` (créée par `deploy/init-test-db.sql`), jamais sur `booky`. Ne pas lancer `prisma migrate reset`.
- Parcours navigateur : Playwright est installé à la racine ; `scripts/screenshots.mjs` montre comment piloter la démo.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
