# Front Booky : build Vite servi par nginx, qui relaie /api vers le service api.
FROM node:22.21-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/
RUN npm ci -w @booky/web -w @booky/shared --include-workspace-root=false
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/web apps/web
RUN cd apps/web && npx vite build

FROM nginx:1.29-alpine
# Seule CONTACT_EMAIL est substituée dans le modèle (les $variables de nginx restent intactes).
ENV CONTACT_EMAIL="" NGINX_ENVSUBST_FILTER="^CONTACT_EMAIL$"
COPY apps/web/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
