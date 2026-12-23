---
name: design
description: Comment dessiner et construire un écran ou un composant, web ou mobile, des propositions jusqu'à la PR. À lire avant tout nouvel écran, toute refonte ou tout changement visuel, même petit.
---

# Dessiner un écran

La personne choisit la direction, Claude propose et construit.

1. **Lire** [`DESIGN.md`](../../../DESIGN.md), puis les composants qui existent : `packages/ui/src/components` (web), `packages/ui-native/src/components` (mobile). On réutilise avant de créer.
2. **Proposer** deux ou trois directions vraiment différentes pour un nouvel écran ou une refonte, faites avec les vrais composants et des données inventées. Une capture de chacune, un nom court, et celle que tu conseilles. Une correction ou un ajout dans une direction déjà choisie n'en a pas besoin.
3. **Construire au bon endroit.** Ce qui sert à plusieurs écrans va dans la librairie : avec sa story dans `apps/ui-docs` pour le web, avec son exemple dans l'onglet « Composants » pour le mobile. Le reste va dans les composants de l'app.
4. **Couleurs, espaces et textes** viennent de `packages/tokens`. S'il manque une valeur, l'ajouter là, puis `pnpm tokens`.
5. **Les quatre états** : chargement, vide, erreur, rempli.
6. **Mobile** : préférer ce que le système offre (onglets, titres, panneaux, alertes) à une imitation. Un écran n'importe jamais `expo-haptics`.
7. **Vérifier** avec le skill `verif`, en clair et en sombre, avec un texte très long et une grande taille de texte. Les vibrations et les panneaux natifs s'essaient sur un vrai téléphone.
8. **Garder la décision.** Un choix qui vaut pour la suite s'écrit dans `DESIGN.md`, dans la même PR.

## Changer toute l'allure

1. `packages/tokens/src/palette.ts` : `background`, `foreground`, `primary` et `radius` changent presque tout. Puis `pnpm tokens` et le test des contrastes.
2. Réécrire « L'allure » dans `DESIGN.md`.
3. Reprendre les composants un par un, du bouton aux listes, avant les écrans.
