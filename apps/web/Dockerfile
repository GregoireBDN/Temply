FROM node:22-alpine AS base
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

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/web/.output .
EXPOSE 3000
# Unprivileged user shipped with the node image.
USER node
CMD ["node", "server/index.mjs"]
