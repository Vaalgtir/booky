# Booky

Plateforme d'écriture de livre : lignes de narration par personnage, notes et recherches, chapitres écrits à la main avec preuve d'écriture.

Logiciel libre sous licence [MIT](LICENSE).

## Lancer Booky

**En un clic (macOS)** : double-cliquer sur `start.command` (Docker Desktop doit tourner). Booky s'ouvre sur http://localhost:8080.

**En ligne de commande** :

```sh
docker compose up -d --build --wait
```

Port déjà pris ? `BOOKY_PORT=8090 docker compose up -d --build --wait`.

Compte super admin créé au premier démarrage : `admin@booky.local` / `booky` (à changer via `ADMIN_EMAIL` et `ADMIN_PASSWORD`). La démo publique est sur `/demo` : tout s'y modifie, mais rien n'est enregistré sur le serveur.

## Créer un compte

Il n'y a pas d'inscription : les comptes sont créés à la main, par un **super admin** depuis la page **Comptes** de l'app, ou en ligne de commande :

```sh
docker compose exec api node dist/create-user.js personne@exemple.fr "Prénom" [--super-admin]
# en développement : npm run user:create -w @booky/api -- personne@exemple.fr "Prénom" [--super-admin]
# sur le serveur Coolify : deploy/booky-user.sh personne@exemple.fr "Prénom" [--super-admin]
```

Un mot de passe est généré et affiché une seule fois (ou passez-le en troisième argument). Relancer la commande sur un compte existant réinitialise son mot de passe. Un super admin peut créer d'autres comptes, super admins compris, et leur donner un nouveau mot de passe.

## Configuration

| Variable | Rôle |
| --- | --- |
| `CONTACT_EMAIL` | adresse des liens « Demander un accès » (landing, connexion, aide). Vide : liens masqués. Lue au démarrage du conteneur web (`/config.js`), pas au build. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | super admin créé au démarrage s'il n'existe pas (pratique en local ; en production, préférez la commande ci-dessus). |
| `POSTGRES_PASSWORD` | mot de passe de la base (compose de production). |

## Développement

Node 22 et Docker sont nécessaires (la base Postgres tourne dans Docker).

```sh
cp .env.example .env
npm install
npm run dev          # base Postgres + API (port 3001) + front Vite (port 5173)
```

| Commande | Rôle |
| --- | --- |
| `npm run typecheck` | vérification TypeScript de tous les paquets |
| `npm run lint` | Biome (lint et format) |
| `npm test` | tests (paquet partagé et API, sur la base `booky_test`) |
| `node scripts/screenshots.mjs [url]` | régénère les captures de la landing à partir de la démo |

## Organisation

```
packages/shared   schémas Zod, types, texte brut et opérations de frappe (front et API)
apps/api          Fastify + Prisma (Postgres) : auth, projets, graphe, versions, preuve d'écriture, démo
apps/web          React + Vite : landing, démo, graphe, explorateur, éditeurs, historique, aide
deploy/           compose de production (Coolify) et script SQL de la base de test
```

## Production

Les images `ghcr.io/vaalgtir/booky-api` et `ghcr.io/vaalgtir/booky-web` sont construites par GitHub Actions à chaque push sur `main` et étiquetées par commit (et `latest`). `deploy/docker-compose.yml` les utilise : aucun port publié, réseau interne pour la base, cookie de session `Secure` (HTTPS obligatoire). Déploiement, CI, sauvegardes et retour arrière : [deploy/README.md](deploy/README.md).
