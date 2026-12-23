---
name: reprendre-le-template
description: Comment reprendre dans cette app les corrections et nouveautés du template dont elle vient, sans perdre son design ni son code. À lire quand on demande de mettre l'app à jour avec le template, ou pour une correction de sécurité du template.
---

# Reprendre les nouveautés du template

`.template.json` dit de quelle version du template vient l'app. `pnpm template:update` compare, puis reprend. L'app reste maîtresse : son design et son code passent avant ceux du template.

## 1. Proposer

1. `pnpm template:update` liste les nouveautés. Il faut un accès en lecture au dépôt du template ; `--from <dossier>` lit une copie locale.
2. Lire les changements avec `git show <commit>`, et les présenter en trois groupes : **sécurité et corrections**, **nouveautés utiles à cette app**, **sans intérêt ici**. Une phrase chacun, avec ce que tu conseilles.
3. La sécurité se reprend toujours. Pour le reste, la personne choisit.

## 2. Reprendre

Sur une branche, sans changement en attente :

- tout : `pnpm template:update --take`, la voie normale ;
- une seule correction, si le reste attend : `pnpm template:update --only <commit>`. La version de départ ne bouge pas, et un `--take` plus tard reste possible.

Rien n'est commité. `git reset --hard` annule tout.

## 3. Régler ce que git laisse

Dans un conflit, le haut (`HEAD`) est à l'app, le bas vient du template.

- **Couleurs, `DESIGN.md`, forme des composants, accueil, textes, logo** : garder l'app. Ajouter seulement ce qui manque, comme une nouvelle couleur dont un composant a besoin, avec une valeur qui va avec l'allure de l'app.
- **Logique, sécurité, dépendances** : prendre le template, puis y remettre ce que l'app avait ajouté.
- **Valeurs en haut de `DESIGN.md`** : prendre n'importe quel côté, `pnpm tokens` les réécrit.
- **`pnpm-lock.yaml`** : ne pas l'éditer, `pnpm install` règle ses conflits.

Un changement repris sans conflit peut aussi toucher au design : relire `git diff --cached` sur `packages/ui`, `packages/ui-native` et `packages/tokens`, et remettre ce que la personne avait choisi.

**Migrations.** Quand l'app a les siennes, celles du template ne sont pas copiées : la commande les nomme. Le schéma, lui, est repris.

1. `pnpm db:generate` écrit la migration de cette app.
2. La comparer au SQL du template, `git show FETCH_HEAD:apps/api/drizzle/<fichier>`. Une contrainte, un déclencheur ou un déplacement de données écrits à la main n'y sont pas : les ajouter.
3. Suivre le skill `migration`.

## 4. Vérifier

1. `pnpm install && pnpm generate && pnpm tokens`.
2. `pnpm lint`, `pnpm check-types`, `pnpm test`. Si `arch:check` dit qu'un chiffre a baissé, `pnpm arch:check --update` ; s'il refuse un chiffre venu du template, `pnpm arch:report --baseline` le mesure de nouveau, avec l'accord de la personne.
3. `pnpm look apres` montre que l'allure n'a pas bougé, puis le skill `verif`.
4. Lire les nouvelles variables de `.env.example` et dire lesquelles remplir.
5. Commiter avec `.template.json`, sur une PR qui dit ce qui a été repris et ce qui a été laissé.
