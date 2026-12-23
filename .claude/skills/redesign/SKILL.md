---
name: redesign
description: Comment donner son identité à une app entière, web, mobile et emails, à partir de directions visuelles proposées en images. À lire pour une nouvelle app, ou quand on demande de changer toute l'allure, les couleurs ou le style. Pour un seul écran ou composant, lire design.
---

# Changer l'allure de toute l'app

On change ce qui se voit, jamais ce que l'app fait. Le guide pour la personne est [`docs/redesign.md`](../../../docs/redesign.md).

## 1. Comprendre

Lire `DESIGN.md`. Il faut savoir à quoi sert l'app, pour qui, et l'impression voulue. Si la demande ne le dit pas, le poser en une seule question, avec les couleurs ou le logo imposés s'il y en a.

## 2. Proposer trois directions

Elles diffèrent par l'idée, pas seulement par la teinte : fond clair teinté ou neutre, une ou deux polices, angles vifs ou ronds, contraste doux ou fort. Partir du sujet de l'app, pas d'une mode. Éviter le dégradé violet et la carte blanche sur gris que tout le monde a.

Pour chaque direction, l'une après l'autre :

1. Modifier `packages/tokens/src/palette.ts` : couleurs claires **et** sombres, jusqu'aux `accent` et aux `chart`, puis `radius` et `font`.
2. `pnpm tokens`, puis `pnpm --filter @temply/tokens test`. Une paire illisible se corrige dans la palette, jamais dans le test.
3. `pnpm look <nom>` : quatre captures dans `.look/<nom>/`. Les regarder avant de les montrer. Si le navigateur manque, `CHROMIUM_PATH` en désigne un autre.
4. Garder la palette dans `.look/<nom>/palette.ts`.

Montrer les captures, avec pour chacune un nom court, l'idée en une phrase, et celle que tu conseilles. La personne choisit ; un mélange de deux directions est un choix normal.

## 3. Appliquer celle choisie

1. **Couleurs** : sa palette, puis `pnpm tokens`.
2. **`DESIGN.md`** : réécrire « L'allure » et ce qui a changé dans « Les textes ». La suite s'appuie dessus.
3. **Composants**, seulement ce que la direction demande, dans cet ordre : bouton, champ, carte, liste, badge, panneau. Chaque changement vaut pour toutes les tailles et variantes, et se fait dans `packages/ui` **et** dans `packages/ui-native`. Garder les noms, les props, les vibrations et les états d'erreur, d'attente et désactivé.
4. **Accueil** : `apps/web/src/components/LandingPage.tsx`, et le premier onglet du mobile.
5. **Images** : `apps/web/public/logo.svg`, avec ses deux parties `background` et `mark`, puis `pnpm --filter @temply/web icons`, qui redessine aussi les icônes du mobile. Proposer un logo, ne pas l'imposer.

## 4. Vérifier

1. `git diff --stat` ne montre que `packages/tokens`, `packages/ui`, `packages/ui-native`, `DESIGN.md`, l'accueil, les images et les fichiers écrits par `pnpm tokens`. Un service, une route, un hook ou un test modifié est une erreur : le remettre.
2. Aucune couleur écrite à la main hors de `packages/tokens`.
3. `pnpm lint`, `pnpm check-types`, `pnpm test`, puis le skill `verif` : connexion, inscription, profil, et un email dans Mailpit, en clair et en sombre.
4. Le mobile s'essaie sur un vrai téléphone, dans l'onglet « Composants ». Sans téléphone, en faire une image : dans une **copie jetable** du projet, ajouter `react-dom` et `react-native-web` à `apps/mobile`, ne garder que l'écran « Composants » dans `src/app` avec un `_layout.tsx` réduit à `ThemeProvider` et `Slot`, puis `npx expo export --platform web`. Dire que ce n'est pas un essai sur téléphone.
