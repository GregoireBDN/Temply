# Temply

Monorepo **pnpm + Turborepo** : une API NestJS et ses clients, avec un client API typé partagé.

```
apps/
  api/          NestJS (Fastify), port 4000, routes préfixées /api
  web/          React 19 + TanStack Start, port 3000
<!-- mobile -->
  mobile/       Expo (React Native), iOS et Android
<!-- /mobile -->
  ui-docs/      Storybook des composants web, port 6006
packages/
  tokens/       les couleurs, les espaces et les textes
  ui/           les composants web
<!-- mobile -->
  ui-native/    les composants mobiles
<!-- /mobile -->
  api-client/   le client API généré
  shared/       les schémas partagés
```

## Démarrer

Il faut Node.js 22 ou plus, pnpm (`corepack enable`) et Docker.

```bash
pnpm install
docker compose up -d
cp -n apps/api/.env.example apps/api/.env   # puis remplir JWT_SECRET
pnpm db:migrate
pnpm dev
```

Le web est sur <http://localhost:3000>, l'API sur <http://localhost:4000/api>, et les emails envoyés en développement sur <http://localhost:8025>.

<!-- mobile -->

Pour l'app mobile, lancez `pnpm mobile` dans un autre terminal et visez le QR code avec l'iPhone. Le guide est dans [`docs/mobile.md`](docs/mobile.md).

<!-- /mobile -->

## Changer l'allure

Lisez [`DESIGN.md`](DESIGN.md). Les couleurs sont dans `packages/tokens/src/palette.ts` ; `pnpm tokens` les applique partout.

## Vérifier

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

L'architecture et les conventions sont dans [`CLAUDE.md`](CLAUDE.md).
