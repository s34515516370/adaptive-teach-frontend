# Build the static kb-web SPA. scripts/k3d-images.sh stages the web/ workspace
# plus deploy/nginx into a temporary context so this Dockerfile stays plain.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY kb-web/package.json kb-web/
COPY admin-web/package.json admin-web/
RUN npm ci --no-audit --no-fund
COPY tsconfig.base.json ./
COPY scripts ./scripts
COPY shared ./shared
COPY kb-web ./kb-web
RUN npm run build --workspace kb-web

FROM nginx:1.27-alpine
COPY deploy/nginx/nginx-main.conf /etc/nginx/nginx.conf
COPY deploy/nginx/kb-web.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/kb-web/dist /usr/share/nginx/html
EXPOSE 8080
