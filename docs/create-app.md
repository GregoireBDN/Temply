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
- Elle laisse dans Temply l'app d'exemple « Habitudes », avec ses écrans et ses tables.
- Elle crée `apps/api/.env`, avec un secret propre à cette app. Ce fichier n'est jamais commité.
- Elle note la version de départ dans `.template.json`, pour reprendre plus tard les corrections de Temply.
- Elle ajoute la commande et le skill qui les reprennent.

La connexion Google, Apple et les statistiques PostHog restent éteintes tant que leurs clés ne sont pas dans `apps/api/.env`.

## Reprendre les nouveautés de Temply

Une app créée ne change pas toute seule. Dans son dossier, demandez à Claude « reprends les nouveautés du template », ou lancez :

```bash
pnpm template:update                 # la liste, sans rien changer
pnpm template:update --take          # tout reprendre
pnpm template:update --only <commit> # une seule correction, par exemple de sécurité
```

La commande reconstruit Temply au nom de l'app, avant et après les nouveautés, et git reporte la différence. Le design et le code de l'app restent. Si les deux ont changé la même ligne, git le montre et on choisit. Rien n'est commité, et `git reset --hard` annule tout.

Une app dont `.template.json` n'a que `template` et `commit` date d'avant cette commande. Copiez-y `scripts/create-app/files/template-update.mjs` dans `scripts/`, puis ajoutez à `.template.json` :

```json
"rules": "scripts/create-app/rules.mjs",
"app": { "name": "Mon App", "appId": "com.monnom.monapp", "platforms": "web+mobile" }
```

Dans Temply, une correction utile aux apps tient dans une seule PR : elle peut alors être reprise seule.

## Pourquoi pas le mobile seul

L'app web est gardée avec l'app mobile. Les emails contiennent un code à taper dans l'app, mais aussi un lien qui ouvre une page web, et les stores demandent des pages web (confidentialité, suppression du compte).

## Ensuite

1. Suivre « Démarrer » dans le `README.md` de la nouvelle app.
2. Donner son allure à l'app : [`docs/redesign.md`](redesign.md).
3. La mettre en ligne : [`docs/deploy.md`](deploy.md).

Les ports sont ceux de Temply : 3000, 4000, 5432, 1025 et 8025. Une seule app du template peut tourner à la fois sur l'ordinateur, sauf à les changer.
