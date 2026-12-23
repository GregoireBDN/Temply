---
name: migration
description: Comment changer le schéma de la base sans risque, du schéma Drizzle aux tests de contraintes. À lire dès qu'une table, une colonne, un enum ou une contrainte change dans apps/api.
---

# Une migration

1. **Une seule à la fois.** Vérifier qu'aucune PR ouverte n'ajoute un fichier dans `apps/api/drizzle/` : les numéros se télescoperaient.
2. **Schéma.** Modifier le `*.schema.ts` du domaine et l'exporter depuis `database/schema/index.ts`. Une nouvelle table part de `...coreColumns`. Une table privée prend aussi `userId: ownerColumn()` et `ownerPolicy('<table>')` : copier `apps/api/src/note/`, tests compris. Un montant est un entier en centimes, un jour est une `date`, jamais un flottant.
3. **Générer** avec `pnpm db:generate`, puis relire le SQL.
   - Vérifier que `ENABLE ROW LEVEL SECURITY` et `CREATE POLICY` y sont pour une table privée.
   - Un lien entre deux tables privées porte sur `(x_id, user_id)`, avec `unique(id, user_id)` sur la table visée : sinon une ligne pourrait pointer vers celle d'un autre.
   - Une valeur unique l'est par utilisateur : l'index unique commence par `user_id`.
   - Une vue sur une table privée est créée avec `security_invoker = true`.
4. **Chaque règle devient une contrainte** (check, clé étrangère avec le bon `ON DELETE`, index unique), pas seulement un `if` dans un service.
5. **Les lignes existantes d'abord.** Corriger celles qui cassent la règle si la correction est certaine, sinon arrêter la migration avec leur nombre.
6. **Un test par contrainte**, qui insère une ligne interdite et attend le refus.

Les tests utilisent la base `<nom>_test`, créée et migrée toute seule. Postgres doit tourner (`docker compose up -d`).

Ne jamais modifier une migration déjà fusionnée : en ajouter une.
