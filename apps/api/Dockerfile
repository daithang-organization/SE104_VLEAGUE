# Production multi-stage Dockerfile for VLeague Backend (NestJS + Prisma 7, non-root UID 10001)
# Build context MUST be the monorepo root (.), e.g.:
#   docker build -f apps/api/Dockerfile -t vleague-api:prod .

# Stage 1: Install workspace deps, generate Prisma Client, and build NestJS
FROM node:22-slim AS builder
WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends openssl ca-certificates && \
    rm -rf /var/lib/apt/lists/* && \
    corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/

RUN pnpm install --frozen-lockfile --shamefully-hoist

COPY apps/api apps/api
COPY promo_candidates promo_candidates

WORKDIR /app/apps/api
RUN DATABASE_URL="postgresql://build:build@localhost:5432/vleague?schema=public" \
    node ../../node_modules/prisma/build/index.js generate && \
    pnpm run build

# Stage 2: Minimal non-root runtime (UID/GID 10001, port 8080, file-mount secret support)
FROM node:22-slim AS runner
WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends openssl ca-certificates && \
    rm -rf /var/lib/apt/lists/* && \
    groupadd -g 10001 vleague && \
    useradd -u 10001 -g 10001 -m -s /usr/sbin/nologin vleague

COPY --from=builder --chown=10001:10001 /app/node_modules /app/node_modules
COPY --from=builder --chown=10001:10001 /app/package.json /app/package.json
COPY --from=builder --chown=10001:10001 /app/apps/api/package.json /app/apps/api/package.json
COPY --from=builder --chown=10001:10001 /app/apps/api/dist /app/apps/api/dist
COPY --from=builder --chown=10001:10001 /app/apps/api/prisma /app/apps/api/prisma
COPY --from=builder --chown=10001:10001 /app/apps/api/prisma.config.ts /app/apps/api/prisma.config.ts
COPY --from=builder --chown=10001:10001 /app/apps/api/load-secrets.cjs /app/apps/api/load-secrets.cjs
COPY --from=builder --chown=10001:10001 /app/promo_candidates /app/promo_candidates

RUN mkdir -p /app/apps/api/uploads && chown -R 10001:10001 /app/apps/api/uploads

ENV NODE_ENV=production
ENV PORT=8080

WORKDIR /app/apps/api
EXPOSE 8080
USER 10001:10001

CMD ["node", "-r", "/app/apps/api/load-secrets.cjs", "dist/src/main.js"]
