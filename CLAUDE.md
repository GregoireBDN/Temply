# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Monorepo Structure

pnpm + Turborepo monorepo. The web and mobile apps share one API, one typed client and one palette:

- `apps/api` — NestJS backend (Fastify adapter), port 4000, all routes prefixed with `/api`
- `apps/web` — React 19 + TanStack Start (SSR), port 3000
- `apps/mobile` — Expo (React Native) app for iOS and Android, Expo Router ([`docs/mobile.md`](docs/mobile.md))
- `apps/ui-docs` — Storybook v9 for the `@temply/ui` component library, port 6006
- `packages/shared` — `@temply/shared`, shared Zod schemas used by both apps
- `packages/ui` — `@temply/ui`, the Radix + Tailwind component library consumed by `apps/web` and documented by `apps/ui-docs`
- `packages/ui-native` — `@temply/ui-native`, the mobile components, with their haptics
- `packages/tokens` — `@temply/tokens`, the palette both apps read
- `packages/api-client` — `@temply/api-client`, the generated API client and the session renewal both apps use
- `packages/config-typescript` — shared TypeScript configs (`base.json`, `nestjs.json`, `react.json`, `react-native.json`)

## Commands

```bash
# From repo root — runs all apps via Turborepo
pnpm create-app      # a new app from this template (docs/create-app.md)
pnpm dev
pnpm build
pnpm test
pnpm lint
pnpm check-types
pnpm mobile          # Expo dev server of the mobile app
pnpm tokens          # rewrite what follows from the palette: web CSS, emails, splash
pnpm look <name>     # pictures of the look, light and dark, in .look/<name>/
pnpm generate        # regenerate OpenAPI spec + typed web client (see "Typed API client")

# Scoped to a single app
pnpm --filter @temply/api dev
pnpm --filter @temply/web dev
pnpm --filter @temply/ui-docs dev   # Storybook

# Database (run from apps/api or use --filter)
pnpm --filter @temply/api db:generate   # generate Drizzle migrations
pnpm --filter @temply/api db:migrate    # apply migrations
pnpm --filter @temply/api db:studio     # Drizzle Studio

# Run a single web test
cd apps/web && pnpm vitest run src/path/to/test.ts

# Run API tests
cd apps/api && pnpm vitest run src/auth/auth.service.spec.ts
```

`pnpm lint` also runs `scripts/check-specifiers.mjs` (no `latest` or nightly tag), `scripts/check-licenses.mjs` and `pnpm arch:check`, the clean code ratchet (rules in the `code-propre` skill).

**Design**: read [`DESIGN.md`](DESIGN.md) before any screen, web or mobile. Its values are generated from `packages/tokens` (`pnpm tokens`), its prose is written by hand.

**Skills** in `.claude/skills/`: `design` before any visual change, `redesign` to change the look of the whole app ([`docs/redesign.md`](docs/redesign.md)), `code-propre` before a refactor, `migration` for any schema change, `verif` before calling a change done.

**The example app**, « Habitudes » (`habit` in the API, `habits` in the apps), shows what the template can do; `create-app` leaves it out (`rules.mjs`). Keep its code in its own folders, a migration of its tables apart with `_habit` in its name, and no trace of it in what an app receives: `rules.test.mjs` fails otherwise.

**A new app** comes from `pnpm create-app`: every file that names Temply is renamed, and `scripts/create-app/rules.test.mjs` fails when a trace would be left. An app follows the template with `pnpm template:update` (`scripts/create-app/files/`), which runs `rules.mjs` of both versions: keep it one self-contained file.

**Supply chain**: `pnpm-workspace.yaml` refuses a version younger than 7 days or published with weaker trust; never lower these settings, add an exact `name@version` exception with its reason. `node scripts/audit-prod.mjs` refuses a known high or critical vulnerability.

Pre-commit hook runs `lint-staged`: ESLint + Prettier on `.ts`/`.tsx`, Prettier on JSON/MD/YAML.

**Testing note**: Both apps use **Vitest**. The web app's `test` script runs `vitest run`. The API also has a `vitest.config.ts` (Node environment, picks up `src/**/*.spec.ts`) and its `test` script runs `vitest run` — use `pnpm --filter @temply/api test` (or the `pnpm vitest run <file>` form above for a single spec). API specs run on a dedicated `<database>_test` database, created and migrated by `apps/api/vitest.test-database.ts`: Postgres must be running.

## Typed API client (codegen pipeline)

The web and mobile apps talk to the API through a **generated, type-safe client**, `@temply/api-client` — do not hand-write fetch calls or edit the generated output.

1. `apps/api` generates `apps/api/openapi.json` (`src/generate-spec.ts` boots the Nest app in-memory and dumps the Swagger document).
2. `packages/api-client` turns that spec into a typed fetch client with `@hey-api/openapi-ts`, in `src/generated/` (git-ignored).
3. `pnpm generate` runs both in order; `build`, `lint`, `test` and `check-types` depend on it.

Run it after changing API DTOs or controllers. Annotate every endpoint with `@nestjs/swagger` decorators; a body needs its `@ApiBody({ type })`, or the client gets no type for it.

**A long list** (search, filter, order, pages) copies the notes: `ListNotesDto` on the API, `PagedList` of the client (read with `useSyncExternalStore`), the filters in the address on the web (`readNoteSearch`), `RowList` and `SwipeRow` on mobile. **A dashboard** copies `NoteDashboard` (web and mobile): figures computed by one API route in the user's time zone (`NoteService.summary`), shown with `BarChart`. A `@Query()` DTO needs its `@ApiQuery({ type })`, like a body.

`installSessionRefresh` renews an expired session once and replays the request: the web renews with its cookie (`apps/web/src/lib/api-client.ts`), the mobile app with the token of its keychain (`apps/mobile/src/lib/api.ts`).

## API Architecture (NestJS)

Standard NestJS module structure: each domain has a `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `*.schema.ts`. Current modules: `Auth`, `User`, `Email`, `Database`, `Analytics`, `Health`, `Notification`, and `Note`, the example of a private resource.

**Database**: `DatabaseService` exposes `db` (a Drizzle `PostgresJsDatabase`). All tables extend `coreColumns` from `apps/api/src/database/schema/core.schema.ts` which adds `id` (UUID PK), `createdAt`, `updatedAt`. Import schemas via `apps/api/src/database/schema/index.ts`.

**Row owners**: PostgreSQL itself keeps each user to their own rows, even when a service forgets to filter.

- A private table has `userId: ownerColumn()` and `ownerPolicy('<table>')` (`database/schema/owner.ts`); copy `apps/api/src/note/`, spec included, then delete it once the app has its own, with `apps/web/src/components/notes/` and the `notes` screens of the other apps, which show it. `owner.spec.ts` fails on a table without an owner that is not in its `WITHOUT_OWNER` list, and on a link between private tables that leaves out `user_id`.
- Each signed-in request runs in one transaction that belongs to its user (`OwnerScopeInterceptor`): services just use `DatabaseService.db`, without a `user_id` filter, and someone else's row is a 404. A route that fails undoes all its writes, and a query that may fail and be ignored needs its own `db.transaction(...)`.
- `@WithoutOwnerScope()` is for the account routes under `/api/auth`, which must keep some writes when they refuse (wrong codes). Outside a request, a job calls `DatabaseService.asOwner(userId, ...)`; without it, no private row is visible.
- The API's connections run as the role `temply_app`, created by the migration `0008`, with the same `DATABASE_URL`; migrations keep that account, which must be able to create a role. In production the API refuses to start when the protection does not hold (`database/row-security.ts`). A connection pooler that refuses the `role` startup parameter cannot be used.

**Auth**: Cookie-based JWT (`httpOnly`, `sameSite: lax`). The `token` cookie holds a 15-minute JWT, renewed by a rotating 30-day `refresh_token` cookie. Use `@UseGuards(JwtGuard)` on protected routes — `JwtGuard` verifies the cookie, or the mobile app's `Authorization: Bearer`, and attaches `{ sub: userId }` to `request.user`; read it via the `@CurrentUser()` decorator (`apps/api/src/auth/decorators/`). Each sign-in is one session (`SessionsService`): the user lists and ends them on `/api/auth/sessions`, a refresh token presented twice ends its session, except within a minute when the answer was lost. Four auth paths coexist:

- **Password auth**: `register` / `login` / `logout` (passwords hashed with `bcryptjs`), plus `forgot-password` / `reset-password` and email verification (`verify-email`, `resend-verification`). Each of these emails carries a link and a 6-digit code for the same action (`EmailTokensService`): only hashes are stored, a code lives 15 minutes, 5 tries, 20 a day per account. A new password ends every session.
- **Google and Apple** (`src/auth/oauth/`, OpenID Connect without a library): `OAuthService` proves who is there (state, nonce, PKCE, signature of the identity token), `IdentitiesService` finds the account. The trip is held by one signed `oauth_flow` cookie, `SameSite=None` for Apple, which posts its answer from its own site. An unverified email is refused; an existing account is joined only when the provider runs the mailbox. `GET /api/auth/providers` tells the apps which buttons to show. A refusal goes back to `/auth?error=…`.
- **Passkeys** (`src/auth/passkeys/`): signing in asks no email, the passkey says who it is. Each question is stored and answered once. A passkey belongs to the domain of `APP_URL`: changing it loses them all. The last way to sign in cannot be deleted.
- **Mobile app** (`native-auth.controller.ts`, `/api/auth/native/*`): the same accounts and sessions, with the tokens in the response instead of cookies. `native/identity` takes the identity token of the phone's own Apple or Google sheet. `NativeClientGuard` refuses any browser, so a web page can never read a token. Google and passkeys go through the phone's browser (`src/auth/handoff/`): it comes back to the app with a one-minute code, worth nothing without the secret the app kept.

**Demo account** (`src/auth/demo/`, `DEMO_ACCOUNT=true`): `POST /api/auth/demo` (`/api/auth/native/demo` for the mobile app) opens one account shared by every visitor, on the staging and the previews. The first visitor of a day finds it new, filled by what each module gives to `DemoService.fillWith` (`note/note.demo.ts`): a module with private rows adds its own, invented. `deploy.sh` forces it off in production.

The password alone has two more protections, which the other paths do not need: an optional second step (`src/auth/second-factor/`: authenticator app, recovery codes; `login` then answers with a `challenge` instead of a session), and `AttemptsService`, which makes the tries on one account wait longer and longer, whatever address they come from.

**Sensitive actions** (delete the account, change its ways to sign in) carry `@UseGuards(ConfirmedGuard)`: they need a sign-in or a confirmation (`/api/auth/confirm`: password, or code by email) less than 10 minutes old. On the web, `installConfirmation` opens `IdentityDialog` and sends the request again: a screen has nothing to do.

**Every request** goes through `configureApp` (`apps/api/src/config/configure-app.ts`): the same-origin check on writes (`same-origin.ts`), cookies, body validation, the `/api` prefix. Swagger is served outside production only.

**Route audit**: `apps/api/src/app.routes.spec.ts` fails when a route answers without a session and is not in its `PUBLIC_ROUTES` list. Account routes (`/api/profile`) act on the session's user only and never take a user id; responses select `publicUserColumns`, so the password hash never leaves the server.

**Analytics & error tracking**: `AnalyticsModule` is `@Global` and exposes `AnalyticsService`, a thin wrapper over the PostHog Node client (`posthog-node`). Inject it to `capture(distinctId, event, props)` product events or `captureException(...)`. It is a **no-op when `POSTHOG_KEY` is unset** (dev default), so call it unconditionally. `AllExceptionsFilter` forwards every unhandled 5xx to `captureException`; auth flows emit `user_signed_up` / `user_logged_in`. The client flushes on shutdown via `onModuleDestroy` (relies on `app.enableShutdownHooks()`). The web side uses `@posthog/react` (`apps/web/src/lib/analytics.tsx`) for client-side autocapture, pageviews, and browser error tracking, identifying/resetting the user in `auth-context.tsx`; it is likewise disabled when `VITE_POSTHOG_KEY` is unset. Note: this covers error tracking + product events, **not** infra metrics — a Prometheus `/metrics` endpoint is not yet implemented.

**Email**: `EmailModule` renders React Email templates (`apps/api/src/email/templates/*.tsx`) to HTML via `react-email` and sends them with `nodemailer` over SMTP. In dev, SMTP points at **Mailpit** (`localhost:1025`, web UI at `localhost:8025`) started by `docker compose`.

**Notifications** (`src/notification/`, [`docs/notifications.md`](docs/notifications.md)): `NotificationService.notify(kind, message)`, as the current user, is the only way to send one. It writes a row in the user's transaction; `NotificationSender`, started by `main.ts`, sends it by push and email, and reads the user's choices and quiet hours at that moment. A new kind goes in `notification-kinds.ts`, without a migration. A device belongs to a session and stops with it. The text shows on a locked screen: never put anything private in it.

**Path alias**: `#/*` resolves to `./src/*` in both the API and web apps.

## Web Architecture (TanStack Start)

**One address**: the browser calls `/api/...` on the web origin, and `routes/api/$.ts` forwards it to `API_URL` (`lib/api-proxy.ts`). Never call the API's own address from the browser. `getMe` (`lib/auth.ts`) reads the session for a page rendered by the server and renews it when the access token has expired. The API believes `X-Forwarded-For` only from `TRUSTED_PROXIES`.

File-based routing via TanStack Router — routes live in `apps/web/src/routes/`. `routeTree.gen.ts` is auto-generated; never edit it manually. The root layout is `routes/__root.tsx`.

**UI components**: live in the shared `@temply/ui` package (`packages/ui/src/components/`), Radix UI primitives styled with Tailwind CSS v4. Import them from `@temply/ui`. Use the `cn()` helper (`@temply/ui/lib/utils`, clsx + tailwind-merge) for class merging. App-specific composite components stay under `apps/web/src/components/`.

**Signed-in screens** are a `Screen` (`src/components/Screen.tsx`), whose cards are `Lines`, one thing per `Line` (`@temply/ui`). Settings are one component per line in `src/components/profile/`.

**States**: `defaultPendingComponent` (`PagePending`) and `defaultErrorComponent` (`RouteError`) cover every route; a card that loads or fails by itself uses `SkeletonList` and `ErrorState`.

**Installed app** (`src/lib/pwa/`): `/manifest.json` and `/sw.js` are server routes, coloured from `@temply/tokens`. The service worker opens no cache: it answers a failed page load with the offline page it carries, and shows the notifications. Pages answer `no-store`. Never make it store a page or an API answer. `pnpm --filter @temply/web icons` redraws the icons (web, mobile, emails) and the iPhone launch screens from `public/logo.svg` and the palette; the logo keeps its two ids, `background` and `mark`. On a phone, the navigation is `AppTabBar` (`src/components/app-nav/`).

**Auth state**: client auth context in `apps/web/src/lib/auth-context.tsx`; theme via `apps/web/src/lib/use-theme.ts`.

**Styling**: Tailwind CSS v4 via `@tailwindcss/vite`. Global styles in `apps/web/src/globals.css`; shared design tokens come from `@temply/ui/globals.css`. Theme (light/dark/auto) is initialized via an inline script in `__root.tsx` before hydration to avoid flash.

**Testing**: Vitest + Testing Library (`jsdom` environment).

## Mobile Architecture (Expo)

Screens live in `apps/mobile/src/app/` (Expo Router): `(auth)` when signed out, `(app)` with the system's native tabs when signed in, guarded by `Stack.Protected` in the root layout. `@/*` resolves to `./src/*`. The session is `useSession()` (`src/lib/session.tsx`); the refresh token stays in the phone's keychain, the access token in memory, and a network failure never signs the user out.

**Haptics** live in the components of `@temply/ui-native` (`src/haptics.ts`): a screen never imports `expo-haptics` (lint). A vibration answers a gesture, never a scroll or a display. A `Button` whose `onPress` returns a promise of `true` or `false` shows its progress and vibrates for the result. The user's « Vibrations » setting turns them off.

**Sheets** are the system's: a route listed in `sheets` of its `TabStack`, whose content is a `Sheet`. A screen that loads shows a `SkeletonList`.

**Versions**: `expo`, `react`, `react-native` and the `expo-*` packages move together, with `pnpm --filter @temply/mobile run doctor`; the root overrides keep a single `react` for the whole repository. Everything used today works in Expo Go; a library with its own native code would end that.

**Tests**: Jest with `jest-expo` (React Native needs its preset), Vitest everywhere else.

## Design tokens (`@temply/tokens`)

`packages/tokens/src/palette.ts` is the file to edit to give an app its look (colours, corner, web font); `scale.ts` holds the mobile spacing and text styles. The mobile app reads them directly; `pnpm tokens` writes the web's CSS (`tokens.css` and `font.css` of `packages/ui/src`), the emails' colours (`apps/api/src/email/tokens.ts`), the logo's (`logo.svg`, and `logo-dark.svg` for the dark theme; then run `icons`), the mobile splash colour and the values at the top of `DESIGN.md`, and `pnpm lint` fails when one is out of date. `pnpm look <name>` takes pictures of the main components with the current look, in `.look/<name>/`. A test checks the contrast of every text and surface pair.

## Component Library (`@temply/ui` + `apps/ui-docs`)

`packages/ui` is the single source of truth for primitives. It exports components individually (`@temply/ui/components/*`), the barrel (`@temply/ui`), `./globals.css`, and `./lib/utils`. `apps/ui-docs` is a Storybook v9 (react-vite) instance documenting these components, with `@storybook/addon-vitest` for component tests (`pnpm --filter @temply/ui-docs test-storybook`). The story tests also check that every story fits a 320px screen (`.storybook/vitest.setup.ts`). When adding or changing a primitive, update it in `packages/ui` (not `apps/web`) and add/adjust its story in `apps/ui-docs`.

## Containerisation

```bash
# Dev — lance PostgreSQL + Mailpit (les apps tournent sur le host)
docker compose up -d

# Production — build et lance tous les services
docker compose -f docker-compose.prod.yml up --build -d

# Vérifier les images comme la CI : base vide, compte créé, puis tout est effacé
deploy/smoke.sh
```

`docker-compose.yml` expose PostgreSQL sur `localhost:5432` avec `user/password/temply` et Mailpit (SMTP `localhost:1025`, UI `localhost:8025`) pour correspondre aux valeurs par défaut de `apps/api/.env.example`.

`docker-compose.prod.yml` lit ses variables dans un fichier `.env` à la racine ou dans l'environnement du shell. `POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `APP_URL`, `SMTP_HOST` et `EMAIL_FROM` sont obligatoires ; les identifiants Google et Apple et PostHog sont facultatifs.

**Migrations** : le service `migrate` lance `node dist/database/migrate.js` avec l'image de l'API, et l'API ne démarre qu'après. L'image ne contient ni `drizzle-kit` ni les autres `devDependencies` : une librairie importée par `src` va dans `dependencies`.

**Conteneurs durcis** : sans root, disque en lecture seule (seul `/tmp` s'écrit, 16 Mo), sans droits, mémoire limitée ; la base est sur un réseau sans internet. Du code qui écrit un fichier ailleurs échoue en production.

**Santé** : `/api/health` répond 503 quand la base est injoignable. Une panne des emails est signalée (`smtp.reachable: false`) sans faire échouer la réponse.

Les Dockerfiles (`apps/api/Dockerfile`, `apps/web/Dockerfile`) utilisent un build multi-stage depuis la racine du monorepo. L'API passe par `pnpm deploy --prod --legacy`, qui copie les `files` de son `package.json` (`dist` et `drizzle`). Le web copie uniquement `.output/`.

**Mise en ligne** ([`docs/deploy.md`](docs/deploy.md)) : aperçu par pull request, staging à chaque arrivée sur `main`, production sur un tag `vX.Y.Z` après l'accord du propriétaire. Ne jamais donner cet accord à sa place, ni affaiblir le contrôle « Production waits for an approval » de `release.yml`. `docker-compose.server.yml` s'ajoute à `docker-compose.prod.yml` sur le serveur (images de GHCR, aucun port) ; `deploy/deploy.sh` sert aux trois et `deploy/preview.sh` suit les pull requests, sauf sur un serveur qui a l'app Aperçus, qui lit `docker-compose.preview.yml`. Après un changement dans `deploy/` ou un fichier compose : `deploy/smoke.sh && deploy/test-deploy.sh`.

**Migrations sans coupure** : l'ancienne version tourne pendant la migration et peut revenir après. Ajouter d'abord, supprimer dans une version suivante.

## Environment Setup (API)

Copy `apps/api/.env.example` to `apps/api/.env` and fill in:

- `DATABASE_URL` — PostgreSQL connection string
- Google OAuth credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)
- Apple OAuth credentials (`APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`)
- `JWT_SECRET`
- `APP_URL` — web app origin (default: `http://localhost:3000`)
- SMTP config (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`) — defaults target the dev Mailpit container
