# Production multi-stage Dockerfile for VLeague Frontend (ReactJS + Vite -> Nginx Unprivileged)
# Build context MUST be the monorepo root (.), e.g.:
#   docker build -f apps/web/Dockerfile -t vleague-web:prod .

# Stage 1: Install workspace deps & build static bundle
FROM node:22-slim AS builder
WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/

RUN pnpm install --frozen-lockfile --shamefully-hoist

COPY apps/web apps/web

# Default points to production demo domain so CI builds work cleanly without extra args
ARG VITE_API_BASE_URL=https://tnvhoang.id.vn
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

WORKDIR /app/apps/web
RUN pnpm run build

# Stage 2: Minimal non-root runtime (UID 101, port 8080, compatible with readOnlyRootFilesystem)
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder --chown=101:101 /app/apps/web/dist /usr/share/nginx/html

EXPOSE 8080
USER 101:101

CMD ["nginx", "-g", "daemon off;"]
