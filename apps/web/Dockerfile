FROM node:22-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
# The typed API client is generated from the committed OpenAPI spec.
RUN pnpm --filter @temply/api-client generate
RUN pnpm --filter @temply/web build

FROM node:22-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS runner
# Only `node` runs here: the package managers would only add known flaws. Alpine's
# own fixes published since the digest are taken now; when Trivy refuses an
# image, today's date in ALPINE_FIXES takes them again.
ARG ALPINE_FIXES=2026-12-23
RUN echo "$ALPINE_FIXES" && apk upgrade --no-cache && rm -rf /usr/local/lib/node_modules /opt/yarn-* /usr/local/bin/npm \
  /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/web/.output .
EXPOSE 3000
# Unprivileged user shipped with the node image.
USER node
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://localhost:3000').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/index.mjs"]
