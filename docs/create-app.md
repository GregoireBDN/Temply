# Créer une app avec le template

```bash
pnpm create-app
```

La commande demande un nom, si vous voulez une app iPhone et Android, et l'identifiant sur les stores. Elle crée le projet à côté de Temply, installe les librairies et fait un premier commit.

Sans question, par exemple pour Claude :

```bash
pnpm create-app "Mon App" --platforms web+mobile --id com.monnom.monapp
```

| Option        | Rôle                                                    |
| ------------- | ------------------------------------------------------- |
| `--platforms` | `web+mobile` (par défaut) ou `web`                      |
| `--id`        | L'identifiant sur les stores, `com.example.<app>` sinon |
| `--dir`       | Le dossier à créer, `../<app>` sinon                    |

L'identifiant ne change plus une fois l'app publiée. Avant, il se modifie dans `apps/mobile/app.json`.

## Ce que fait la commande

- Elle copie ce qui est **commité** dans Temply, et remplace son nom partout.
- Elle retire l'app mobile si vous ne la voulez pas. L'API reste entière, donc on peut l'ajouter plus tard.
- Elle crée `apps/api/.env`, avec un secret propre à cette app. Ce fichier n'est jamais commité.
- Elle note la version de départ dans `.template.json`, pour reprendre plus tard les corrections de Temply.

La connexion Google, Apple et les statistiques PostHog restent éteintes tant que leurs clés ne sont pas dans `apps/api/.env`.

## Pourquoi pas le mobile seul

L'app web est gardée avec l'app mobile. Les emails contiennent un code à taper dans l'app, mais aussi un lien qui ouvre une page web, et les stores demandent des pages web (confidentialité, suppression du compte).

## Ensuite

1. Suivre « Démarrer » dans le `README.md` de la nouvelle app.
2. Changer l'allure : `DESIGN.md`, puis `packages/tokens/src/palette.ts`.
3. Remplacer l'accueil : `apps/web/src/components/LandingPage.tsx` et `apps/mobile/src/app/(app)/(home)/index.tsx`.
4. Remplacer le logo `apps/web/public/logo.svg` et les icônes de `apps/mobile/assets`.

Les ports sont ceux de Temply : 3000, 4000, 5432, 1025 et 8025. Une seule app du template peut tourner à la fois sur l'ordinateur, sauf à les changer.
