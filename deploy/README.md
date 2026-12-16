# Déploiement de Booky

Booky tourne sur un serveur Coolify, derrière Cloudflare, à l'adresse https://booky.doug-apes.fr.

## Architecture

```
Navigateur → Cloudflare (proxy, TLS) → Traefik (Coolify, Let's Encrypt) → web (nginx) → api (Fastify) → db (Postgres 17)
```

- **web** : le front React compilé, servi par nginx. Relaie `/api` vers le service api et sert `/config.js` (réglages de l'instance).
- **api** : Fastify + Prisma. Applique les migrations au démarrage et crée le projet de démo s'il manque.
- **db** : Postgres, sur un réseau Docker `internal` sans accès extérieur. Volumes `booky-db` (données) et `booky-backups` (sauvegardes).
- Aucun port publié sur l'hôte : Traefik joint le service web par le réseau Docker de Coolify.
- Chaîne de proxys : Cloudflare → Traefik → nginx → api, d'où `TRUST_PROXY=3` (l'API voit la vraie IP du client).

## Images construites par GitHub Actions

Le serveur ne construit rien. À chaque push sur `main`, `.github/workflows/ci-deploy.yml` enchaîne :

1. **Vérifications** : lint (Biome), typecheck, tests (avec une base Postgres de service), audit des dépendances (non bloquant pour l'instant).
2. **Images** (en parallèle) : `ghcr.io/vaalgtir/booky-api` et `ghcr.io/vaalgtir/booky-web`, étiquetées par le commit complet, avec le cache de build GitHub Actions.
3. **Déploiement** (si les deux réussissent) : étiquette `latest` sur les images vérifiées, appel de l'API Coolify, attente de la fin du déploiement, puis appel de `/api/health` sur le domaine public.

Coolify fournit `SOURCE_COMMIT` (le commit déployé) au compose : `deploy/docker-compose.yml` tire donc exactement les images de ce commit. Sur une pull request, les images sont construites sans être publiées, et rien n'est déployé.

L'auto-deploy de Coolify est coupé : seule la CI déclenche un déploiement, après les vérifications.

## Mise en place (une fois)

1. **DNS** (Cloudflare) : enregistrement `A booky → 37.187.113.57`, proxifié (nuage orange), SSL « Full (strict) ».
2. **Coolify** : projet « Booky », application « docker compose » sur le dépôt `Vaalgtir/booky` (clé de déploiement en lecture seule), branche `main`, `base_directory` `/deploy`, `docker_compose_location` `/docker-compose.yml`, domaine `https://booky.doug-apes.fr` sur le service `web`, auto-deploy coupé.
3. **Variables Coolify** :

   | Variable | Valeur |
   | --- | --- |
   | `POSTGRES_PASSWORD` | généré sur le serveur (`openssl rand -hex 32`), en exécution seulement |
   | `CONTACT_EMAIL` | adresse des demandes d'accès (vide : liens masqués) |

4. **GitHub**, environnement `production` :
   - secrets `COOLIFY_URL` (`https://coolify.doug-apes.fr`), `COOLIFY_APP_UUID`, `COOLIFY_TOKEN` (token Coolify avec les droits `read` + `deploy`, sans `read:sensitive`) ;
   - variable `APP_DOMAIN` = `booky.doug-apes.fr`.
5. **Paquets ghcr.io** `booky-api` et `booky-web` : visibilité **publique**, pour que le serveur les tire sans identifiants (GitHub › Packages › Package settings).

## Comptes

Aucun mot de passe dans l'environnement. Le premier super admin se crée sur le serveur :

```sh
ssh playtime@37.187.113.57
~/booky-user.sh moi@exemple.fr "Prénom" --super-admin
```

`~/booky-user.sh` est une copie de `deploy/booky-user.sh` où `BOOKY_APP_UUID` est déjà renseigné ; il lance `create-user` dans le conteneur api. Le mot de passe est affiché une seule fois. Ensuite, le super admin crée les autres comptes depuis la page **Comptes** de l'app.

## Sauvegardes

Une tâche planifiée Coolify, « Sauvegarde », tourne chaque nuit à 3 h 30 sur le service `db` :

```sh
sh -c 'f=/backups/booky-$(date +%F-%H%M).sql.gz; pg_dump -U booky -d booky --no-owner | gzip > $f.tmp && mv $f.tmp $f && find /backups -name "booky-*.sql.gz" -mtime +14 -delete'
```

Les dumps datés sont gardés 14 jours dans le volume `booky-backups`.

**Restaurer** un dump (après avoir arrêté le service api dans Coolify) :

```sh
db=$(docker ps -q --filter label=com.docker.compose.project=<uuid> --filter label=com.docker.compose.service=db)
docker exec $db ls /backups
docker exec $db sh -c 'dropdb -U booky booky && createdb -U booky booky && gunzip -c /backups/<fichier>.sql.gz | psql -U booky -d booky'
```

Puis redémarrer l'application dans Coolify.

## Retour arrière

Coolify › Booky › Deployments › choisir un déploiement réussi › **Redeploy**. Il reprend le commit de ce déploiement, donc ses images (étiquetées par commit). Les migrations Prisma ne se défont pas : un retour arrière qui franchit une migration doit être vérifié avant.

## Héberger son propre Booky

Le compose et les images sont génériques : il suffit de fournir `POSTGRES_PASSWORD`, éventuellement `CONTACT_EMAIL`, et `SOURCE_COMMIT` (un commit publié, ou rien pour `latest`), puis de placer un proxy HTTPS devant le service `web` et de régler `TRUST_PROXY` sur le nombre de proxys devant l'API.
