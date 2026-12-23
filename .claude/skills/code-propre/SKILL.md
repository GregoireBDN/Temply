---
name: code-propre
description: Règles de code propre et leur contrôle (pnpm arch:check), et méthode pour découper un fichier ou casser un cycle. À lire avant une refonte, quand un fichier dépasse 400 lignes ou quand arch:check échoue.
---

# Code propre

`pnpm arch:check` (dans `pnpm lint`) empêche le code de se dégrader. Les exceptions d'aujourd'hui sont dans `arch-baseline.json` et ne peuvent que diminuer.

## Les règles

1. **Un fichier** : alerte à 400 lignes, refus à 600.
2. **Une fonction** : 80 lignes, 300 pour un composant React.
3. **Complexité** : 15 par fonction (if, ternaire, boucle, `&&`, `||`, `??`).
4. **Paramètres** : 3 au plus, constructeurs à part. Au-delà, un objet.
5. **Pas de cycle** entre domaines de l'API, dossiers de composants web ou fichiers.
6. **Façades** : on importe un autre domaine par son `index.ts`. `common`, `config` et `database` restent ouverts.
7. **Règles métier pures** : une règle vit dans un `*.rules.ts` sans base, horloge ni aléatoire, testé seul. Le service lit, appelle la règle, écrit.

## Quand ça échoue

- Un chiffre monte : corriger le code, pas la référence.
- Un chiffre baisse : `pnpm arch:check --update` abaisse la référence, dans la même PR.
- `pnpm arch:report` affiche tous les chiffres. `--baseline` accepte tout l'existant : seulement avec l'accord de la personne.

## Découper un fichier

1. Tests au vert avant de commencer.
2. Couper là où une seule raison fait changer le code : règles pures, requêtes, conversion en DTO, sous-composant, hook.
3. Un commit qui déplace, puis un commit qui améliore.
4. Le nouveau fichier reste à côté de l'ancien et porte le nom de ce qu'il fait.

## Casser un cycle

- Descendre ce que les deux côtés partagent dans `common/` ou `@temply/shared`.
- Si le socle appelle un domaine optionnel, inverser : le domaine s'enregistre auprès du socle.
