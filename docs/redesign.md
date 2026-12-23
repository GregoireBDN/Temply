# Donner son allure à une nouvelle app

Une nouvelle app fonctionne déjà. Il reste à décider à quoi elle ressemble, sans toucher à ce qu'elle fait.

Le plus simple est de demander à Claude, qui suit le skill `redesign` :

> Redesigne l'app. C'est un carnet de recettes familial, chaleureux et simple.

Il propose trois directions en images, vous en choisissez une, et il l'applique au web, au mobile et aux emails.

## Les trois niveaux

On les prend dans l'ordre, et on peut s'arrêter après chacun.

| Niveau            | Ce qui change                                      | Où                                         |
| ----------------- | -------------------------------------------------- | ------------------------------------------ |
| 1. Les couleurs   | Couleurs, arrondi, police du web                   | `packages/tokens/src/palette.ts`           |
| 2. Les composants | La forme des boutons, champs, cartes et listes     | `packages/ui` et `packages/ui-native`      |
| 3. Le style       | L'accueil, le logo, les icônes, le ton, l'ambiance | `DESIGN.md`, `LandingPage.tsx`, les images |

Le premier niveau suffit pour une app qu'on ne confond plus avec une autre.

## Le faire à la main

1. Modifiez `packages/tokens/src/palette.ts`. `background`, `foreground`, `primary` et `radius` changent presque tout.
2. Lancez `pnpm tokens` : le web, les emails, le logo, l'écran de démarrage du mobile et les valeurs de `DESIGN.md` suivent. Puis `pnpm --filter @temply/web icons` redessine les icônes du web, du mobile et des emails.
3. Lancez `pnpm look essai` : des captures en clair et en sombre arrivent dans `.look/essai/`.
4. Lancez `pnpm --filter @temply/tokens test` : il dit si un texte se lit mal sur son fond.

## Ce que `pnpm tokens` ne change pas

- Le dessin du logo, `apps/web/public/logo.svg`. Gardez ses deux parties, `background` (le fond) et `mark` (le signe). Il prend les couleurs de l'app par les variables de son `<style>` : `--background` est `primary`, `--front` est le texte posé dessus, `--middle` et `--back` en sont déduites. Un logo qui a ses propres couleurs s'écrit sans `<style>`, et `logo-dark.svg` en devient une copie.
- Le nom de l'app dans l'en-tête du site, `apps/web/src/components/Wordmark.tsx`, écrit en trois exemplaires décalés comme le logo. Il suit le nom, la police et la couleur de l'app ; changez son effet si le nouveau logo n'est plus une série.
- La police du mobile, qui est celle du téléphone.
