# Temply

Template full-stack TypeScript prêt à l'emploi : monorepo **pnpm + Turborepo** avec une API NestJS, un front React 19 (TanStack Start, SSR), une app iOS et Android (Expo), une librairie de composants et un pipeline de client API typé de bout en bout.

L'auth, l'envoi d'emails, l'analytics/error-tracking, la CI et le build Docker de prod sont déjà branchés — l'objectif est de démarrer une nouvelle app sans repartir de zéro.

**Créer une app** : `pnpm create-app` ([guide](docs/create-app.md)).

## Sommaire

- [Ce qui est inclus](#ce-qui-est-inclus)
- [Prérequis](#prérequis)
- [Démarrage rapide](#démarrage-rapide)
- [Structure du monorepo](#structure-du-monorepo)
- [Commandes](#commandes)
- [Client API typé](#client-api-typé)
- [Variables d'environnement](#variables-denvironnement)
- [Tests](#tests)
- [Docker](#docker)

## Ce qui est inclus

- **Auth complète** — password (register / login / logout, hash bcrypt), vérification d'email, forgot/reset password, refresh tokens, et OAuth Google (PKCE) + Apple. JWT cookie httpOnly.
- **Emails transactionnels** — templates React Email rendus en HTML, envoyés via nodemailer/SMTP. En dev, tout arrive dans Mailpit.
- **Notifications** — push dans le navigateur et email, avec un choix par type et des heures calmes ([`docs/notifications.md`](docs/notifications.md)).
- **Analytics & error tracking** — wrapper PostHog côté API (product events + exceptions 5xx) et côté web (autocapture, pageviews). No-op tant que les clés ne sont pas renseignées.
- **Client API typé** — la spec OpenAPI est générée depuis l'API et le client fetch web est généré à partir de cette spec (voir [Client API typé](#client-api-typé)).
- **App mobile** — Expo, avec la même API, les mêmes comptes et des vibrations ([guide](docs/mobile.md)).
- **Design partagé** — une palette pour le web et le mobile (`packages/tokens`), décrite dans [`DESIGN.md`](DESIGN.md).
- **Librairie UI** — `@temply/ui` (Radix + Tailwind v4), documentée dans Storybook.
- **CI** — GitHub Actions (`.github/workflows/ci.yml`) : lint, types, tests, build.
- **Docker** — `docker-compose.yml` (dev : Postgres + Mailpit) et `docker-compose.prod.yml` (images durcies, migrations automatiques).
- **Mise en ligne** — aperçu par pull request, staging, versions `vX.Y.Z` avec votre accord et retour arrière ([guide](docs/deploy.md)).

## Prérequis

- **Node.js** ≥ 22 (LTS)
- **pnpm** 10.34.9 (défini via `packageManager` — active-le avec `corepack enable`)
- **Docker** (pour PostgreSQL + Mailpit en local)

## Démarrage rapide

```bash
# 1. Installer les dépendances
corepack enable
pnpm install

# 2. Lancer les services de dev (PostgreSQL + Mailpit)
docker compose up -d

# 3. Configurer l'API
cp apps/api/.env.example apps/api/.env
# éditer apps/api/.env si besoin — les valeurs par défaut ciblent les conteneurs Docker

# 4. Appliquer les migrations de base de données
pnpm db:migrate

# 5. Lancer toutes les apps
pnpm dev
```

| Service         | URL                       |
| --------------- | ------------------------- |
| Web (front)     | http://localhost:3000     |
| API             | http://localhost:4000/api |
| Storybook (UI)  | http://localhost:6006     |
| Mailpit (mails) | http://localhost:8025     |
| PostgreSQL      | localhost:5432            |

## Structure du monorepo

```
apps/
  api/       NestJS (Fastify), port 4000, routes préfixées /api
  web/       React 19 + TanStack Start (SSR), port 3000
  mobile/    Expo (React Native), iOS et Android
  ui-docs/   Storybook v9 pour @temply/ui, port 6006
packages/
  shared/              @temply/shared — schémas Zod partagés
  ui/                  @temply/ui — composants Radix + Tailwind
  ui-native/           @temply/ui-native — composants mobiles
  tokens/              @temply/tokens — couleurs, espaces et textes
  api-client/          @temply/api-client — client API généré
  config-typescript/   configs TS partagées (base / nestjs / react)
```

> Détails d'architecture (modules API, routing web, conventions) : voir [`CLAUDE.md`](./CLAUDE.md).

## Commandes

Toutes lancées depuis la racine (Turborepo orchestre les apps) :

```bash
pnpm dev            # démarre toutes les apps
pnpm build          # build de production
pnpm test           # tests (Vitest)
pnpm lint           # ESLint
pnpm check-types    # tsc --noEmit
pnpm generate       # régénère la spec OpenAPI + le client web typé
pnpm format         # Prettier + ESLint --fix

# Base de données (Drizzle)
pnpm db:generate    # génère une migration
pnpm db:migrate     # applique les migrations
pnpm db:studio      # ouvre Drizzle Studio
```

Scoper à une seule app :

```bash
pnpm --filter @temply/api dev
pnpm --filter @temply/web dev
pnpm --filter @temply/ui-docs dev
```

Un hook pre-commit (`lint-staged`) applique ESLint + Prettier sur les fichiers modifiés.

## Client API typé

Le web et le mobile ne font **pas** d'appels `fetch` à la main — ils consomment un client généré et typé :

1. `apps/api` génère `apps/api/openapi.json` (`pnpm --filter @temply/api generate`).
2. `packages/api-client` génère un client fetch typé dans `src/generated/` à partir de cette spec (`@hey-api/openapi-ts`).
3. `pnpm generate` à la racine enchaîne les deux dans le bon ordre.

Après avoir modifié un DTO ou un controller de l'API, annote l'endpoint avec les décorateurs `@nestjs/swagger` puis relance `pnpm generate`. **Ne jamais éditer `packages/api-client/src/generated/` à la main.**

## Variables d'environnement

Copier `apps/api/.env.example` vers `apps/api/.env`. Principales clés :

- `DATABASE_URL` — chaîne de connexion PostgreSQL
- `JWT_SECRET` — secret de signature des JWT. La changer déconnecte tout le monde et rend illisibles les apps d’authentification liées : il reste alors les codes de secours
- `APP_URL` — origine du front (défaut : `http://localhost:3000`)
- Google : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Apple : `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
- Apps mobiles acceptées : `GOOGLE_NATIVE_CLIENT_IDS`, `APPLE_NATIVE_CLIENT_IDS`

L'adresse de retour à déclarer chez eux est `APP_URL` suivi de `/api/auth/google/callback` ou `/api/auth/apple/callback`.
Un bouton Google ou Apple n'apparaît que si ses clés sont remplies

- SMTP : `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` (défauts → Mailpit)

Les valeurs par défaut de `.env.example` correspondent aux conteneurs de `docker-compose.yml` — l'app tourne en local sans configuration supplémentaire.

L'analytics est optionnelle : renseigner `POSTHOG_KEY` (API) et `VITE_POSTHOG_KEY` (web) pour l'activer. Non renseignées, ces intégrations sont des no-op.

## Tests

Les deux apps utilisent **Vitest**.

```bash
pnpm test                                   # tous les tests
pnpm --filter @temply/api test              # tests API
pnpm --filter @temply/web test              # tests web (jsdom + Testing Library)

# Un seul fichier
cd apps/api && pnpm vitest run src/auth/auth.service.spec.ts
cd apps/web && pnpm vitest run src/components/auth/LoginForm.test.tsx

# E2E web (Playwright)
pnpm --filter @temply/web test:e2e
```

## Docker

```bash
# Dev — PostgreSQL + Mailpit (les apps tournent sur le host)
docker compose up -d

# Prod — build et lance tous les services
docker compose -f docker-compose.prod.yml up --build -d
```

Un `.env` à la racine donne les variables : `POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `APP_URL`, `SMTP_HOST` et `EMAIL_FROM` sont obligatoires, la connexion Google ou Apple est facultative. Les migrations passent toutes seules avant le démarrage de l'API.

`deploy/smoke.sh` construit les images, les démarre sur une base vide et crée un compte, puis efface tout. La CI le lance à chaque pull request.

Pour un serveur, suivre [`docs/deploy.md`](docs/deploy.md).
