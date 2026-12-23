# Roadmap

Le travail est suivi en issues, regroupées en milestones : <https://github.com/GregoireBDN/Temply/milestones>. Une issue sans blocage ouvert porte le label `prêt`.

## M1 Socle propre

Un template sain : routes fermées, librairies à jour, garde-fous de Capi.

- #3 Ajouter les workflows de sécurité à la CI (toi)
- #4 Remplacer les librairies abandonnées

## M2 Connexion

L’authentification de Capi dans Temply, pour le web et le mobile : jeton, sessions, passkeys, deuxième étape, propriétaire par ligne.

- #5 Accepter un jeton de session pour les apps mobiles
- #6 Garder la session au rechargement d’une page web
- #7 Réparer et tester la connexion Google et Apple
- #8 Lister ses appareils et les déconnecter
- #9 Se connecter avec une passkey (Face ID)
- #10 Ajouter la deuxième étape et le blocage après trop d’essais
- #11 Donner un propriétaire à chaque ligne de la base

## M3 Design partagé

Les couleurs, le client API et les textes dans leurs propres packages, et un DESIGN.md qui guide chaque redesign.

- #12 Sortir les couleurs et les espacements dans `packages/tokens`
- #13 Partager le client API typé dans `packages/api-client`
- #14 Générer un `DESIGN.md` et ajouter le skill de design
- #15 Enrichir les composants web avec ceux de Capi
- #16 Rendre l’app web installable

## M4 App mobile Expo

Une app iOS et Android qui utilise la même API : connexion, onglets natifs, réglages, composants natifs, retours haptiques.

- #17 Créer l’app Expo et sa base
- #18 Créer les composants natifs dans `packages/ui-native`
- #19 Ajouter les retours haptiques aux composants natifs
- #20 Se connecter depuis l’app mobile
- #21 Ajouter Apple, Google et les passkeys sur mobile
- #22 Construire les onglets, le profil et les réglages
- #23 Ouvrir un compte Apple Developer (toi)

## M5 Notifications

Notifications push et email, avec un choix par type et des heures calmes.

- #24 Reprendre le moteur de notifications de Capi
- #25 Envoyer des notifications push sur mobile

## M6 Créer une app

La commande create-app : nom, web ou mobile ou les deux, couleurs, et c’est parti.

- #26 Écrire la commande `pnpm create-app`
- #27 Écrire le guide et le skill de redesign d’une nouvelle app
- #28 Aider une app créée à reprendre les nouveautés du template
- #29 Créer une vraie app avec le template (toi)

## M7 Mise en ligne

Staging, aperçu par pull request, releases, et envoi sur TestFlight et Google Play.

- #30 Reprendre la mise en ligne de Capi
- #31 Construire et envoyer l’app mobile sur les stores
- #38 Réparer l’image Docker de production de l’API

## Ce qui reste commun

L’API est gardée en entier et sert le web et le mobile. Le web se connecte par cookies, le mobile par jeton. Les couleurs, le client API et les schémas sont partagés ; les composants web et mobiles sont séparés.
