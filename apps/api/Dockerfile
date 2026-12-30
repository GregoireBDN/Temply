FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @temply/api build
# Copies the package's `files` (dist/ and the drizzle/ migrations) and the
# production dependencies. `--legacy`: pnpm 10 otherwise refuses workspace
# packages that are not injected.
RUN pnpm --filter @temply/api deploy --prod --legacy /prod/api

FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS runner
# Only `node` runs here: the package managers would only add known flaws. Alpine's
# own fixes published since the digest are taken now; when Trivy refuses an
# image, today's date in ALPINE_FIXES takes them again.
ARG ALPINE_FIXES=2026-12-23
RUN echo "$ALPINE_FIXES" && apk upgrade --no-cache && rm -rf /usr/local/lib/node_modules /opt/yarn-* /usr/local/bin/npm \
  /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /prod/api .
EXPOSE 4000
# A 5xx (the database is down) makes `fetch` resolve with `ok: false`, so the
# container is reported unhealthy.
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://localhost:4000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Unprivileged user shipped with the node image.
USER node
CMD ["node", "dist/main"]
