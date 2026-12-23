---
name: verif
description: Comment vérifier qu'un changement marche vraiment avant de le dire terminé, avec captures téléphone et ordinateur. À lire avant d'ouvrir une PR qui change l'app, ou quand on demande de lancer ou tester l'app.
---

# Vérifier un changement

1. **Les tests de ce qui a changé** pendant le travail (`pnpm vitest run <fichier>` dans l'app), puis `pnpm lint` et `pnpm check-types` avant la PR.
2. **L'app pour de vrai** : `docker compose up -d`, `pnpm db:migrate`, `pnpm dev`. Les emails arrivent sur http://localhost:8025.
3. **Regarder** chaque écran modifié à 320, 390 et 1280 px, en clair et en sombre : débordements, textes coupés, défilement horizontal, cibles tactiles de moins de 44 px.
4. **Essayer les cas pénibles** : nom très long, liste vide, erreur du serveur, session expirée.
5. **Dire ce qui a été vérifié**, et ce qui ne l'a pas été et pourquoi. Un test qui échoue est montré, jamais caché ni désactivé.
