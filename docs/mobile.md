# App mobile

L'app iOS et Android est dans `apps/mobile`, faite avec Expo. Elle utilise la même API que le web.

## L'essayer sur ton iPhone

Il faut l'ordinateur et l'iPhone sur le même Wi-Fi. Aucun compte Apple Developer n'est nécessaire.

1. Installe **Expo Go** depuis l'App Store.
2. Sur l'ordinateur, une seule fois : `pnpm install`, `docker compose up -d`, copie `apps/api/.env.example` en `apps/api/.env`, puis `pnpm --filter @temply/api db:migrate`.
3. Lance l'API : `pnpm --filter @temply/api dev`.
4. Dans un autre terminal : `pnpm mobile`.
5. Ouvre l'appareil photo de l'iPhone et vise le QR code.

L'app trouve l'API toute seule : elle appelle l'ordinateur qui la sert, sur le port 4000. Les emails arrivent dans Mailpit, sur <http://localhost:8025> : l'app demande le code à 6 chiffres qu'ils contiennent.

### Si ça bloque

- **« Pas de connexion »** : le pare-feu de l'ordinateur bloque le port 4000, ou l'iPhone n'est pas sur le même réseau (attention aux Wi-Fi invités). Ouvre `http://<adresse de l'ordinateur>:4000/api/health` dans Safari pour vérifier.
- **Le QR code n'ouvre rien** : accepte l'accès au réseau local demandé par Expo Go (Réglages › Expo Go › Réseau local).
- **« SDK incompatible »** : Expo Go ne suit que la dernière version d'Expo. Mets l'app à jour, ou passe par une version de développement.

## L'essayer sans ordinateur

`mobile-preview.yml` publie l'app sur Expo, d'où Expo Go l'ouvre. Il faut Tailscale sur l'iPhone, pour joindre le serveur.

| App              | Publiée                                           | Où trouver son code QR                                           | Serveur                                            |
| ---------------- | ------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------- |
| **Staging**      | à chaque arrivée sur `main` qui la change         | résumé du dernier run de **Actions › Mobile preview** sur `main` | le staging                                         |
| **Pull request** | à chaque commit, si l'app ou `ui-native` y change | commentaire de la PR                                             | le staging, ou l'aperçu de la PR si l'API y change |

Le code QR ne change pas d'une version à l'autre : fermez l'app et rouvrez-la. Celui du staging change seulement avec la version du SDK d'Expo. L'app d'une PR s'efface à sa fermeture. Quand elle utilise l'aperçu de la PR, celui-ci doit être lancé.

Avec l'app [Aperçus](https://github.com/GregoireBDN/apercus), chaque PR a sur sa carte « Ouvrir dans Expo », « Régénérer » et « Couper ». « Générer » publie aussi l'app d'une PR qui n'y change rien. Une app coupée le reste, même après un nouveau commit, jusqu'à « Générer ».

Expo reçoit le code de l'app, jamais un compte ni un mot de passe : ils vont du téléphone à votre serveur.

À faire une fois, en plus de la [mise en ligne](deploy.md) et de sa variable `PREVIEW_DOMAIN` :

1. Sur [expo.dev › Access tokens](https://expo.dev/settings/access-tokens), créez un jeton limité à votre compte, rôle **Developer**.
2. Dans GitHub, **Settings › Secrets and variables › Actions › Secrets**, ajoutez-le sous le nom `EXPO_TOKEN`.
3. Sur l'iPhone, connectez Expo Go au même compte.
4. Lancez **Actions › Mobile preview › Run workflow**. Le premier run crée le projet Expo, au nom du `slug` d'`app.json`.

Ce jeton peut publier sur **tous** les projets du compte Expo. Les jobs qui l'ont ne lancent donc que les scripts de `main`, et traitent ce qu'une PR a construit comme des données : elle ne publie que sur son canal `pr-<numéro>`, et un changement de `scripts/mobile-preview/` ne sert qu'une fois fusionné. Gardez la double vérification du compte Expo.

Pour l'éteindre, supprimez le secret et révoquez le jeton. `eas-cli` a son propre lockfile, dans `scripts/mobile-preview/`, pour ne pas mêler ses paquets à ceux de l'app.

## Sans Expo Go

`pnpm --filter @temply/mobile ios` compile l'app avec Xcode sur un Mac et l'installe sur le simulateur, ou sur l'iPhone avec `--device`. Un compte Apple gratuit suffit, mais l'app expire au bout de 7 jours. Il faudra cette voie dès qu'une librairie avec son propre code natif sera ajoutée.

## L'envoyer sur TestFlight

C'est la vraie app, installée sur l'iPhone sans Xcode : notifications, connexion Apple, Face ID. Il faut un compte Apple Developer payant et un compte Expo, dont l'offre gratuite compile 15 versions iPhone par mois.

À faire une fois :

1. Pour une app créée depuis le template, `npx eas-cli init` dans `apps/mobile` crée son projet Expo.
2. Sur [expo.dev](https://expo.dev), dans les variables d'environnement du projet, ajoutez `EXPO_PUBLIC_API_URL`, l'adresse HTTPS du serveur, pour l'environnement **preview**.

Puis, à chaque version :

```bash
pnpm --filter @temply/mobile testflight
```

La première fois, la commande demande de se connecter à Expo et à Apple, puis crée l'identifiant, le certificat, la clé des notifications et la fiche App Store Connect. L'app est compilée chez Expo, puis envoyée à Apple. Votre compte est ajouté aux testeurs internes, qui n'attendent pas de validation d'Apple : ouvrez l'app TestFlight sur l'iPhone.

## Ouvrir la démo

Avec `DEMO_ACCOUNT=true` côté API, l'écran de connexion propose « Démo » : un compte rempli de données inventées, sans rien saisir. La bande ne s'affiche pas sur un serveur qui ne le propose pas.

## Se connecter avec Apple

Le bouton apparaît sur iPhone et iPad, et marche dans Expo Go sans réglage tant que l'API tourne en développement. Pour une app compilée :

1. Il faut un compte Apple Developer payant : `usesAppleSignIn` et `enableRemoteNotifications` dans `app.json` demandent des autorisations que le compte gratuit n'a pas. Avec un compte gratuit, retirez ces deux lignes.
2. Mettez l'identifiant de l'app dans `APPLE_NATIVE_CLIENT_IDS`, côté API.

## Se connecter avec Google ou une passkey

L'app ouvre la page du site dans le navigateur du téléphone, puis revient seule : aucun identifiant de plus à créer chez Google, aucun domaine à associer, et cela marche dans Expo Go sur iPhone. Il faut que l'app et le site aient la même adresse, en HTTPS (`EXPO_PUBLIC_API_URL` et `APP_URL`), et que `scheme` dans `app.json` soit égal à `APP_SCHEME` côté API. Les passkeys s'ajoutent sur le site : Réglages › Passkeys › « Ajouter » l'ouvre, et l'app sait les supprimer.

L'App Store impose la connexion Apple à une app qui propose celle de Google.

## Les notifications

Réglages › Notifications marche tout de suite pour les emails et les heures calmes. La ligne « Sur cet appareil » apparaît une fois l'app reliée à un compte Expo, gratuit, qui transmet les notifications à Apple et à Google :

1. Dans `apps/mobile`, `npx eas-cli init` crée le projet et écrit son `projectId` dans `app.json`.
2. **Android** : ajoutez la clé Firebase au projet Expo ([guide d'Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/)), puis compilez l'app. Expo Go ne reçoit pas de notifications sur Android.
3. **iPhone** : l'app passe par TestFlight ([ci-dessous](#lenvoyer-sur-testflight)). La première compilation propose de créer la clé d'Apple pour les notifications : acceptez.

L'app ne demande l'autorisation que lorsqu'on active cette ligne. La déconnexion arrête les notifications du téléphone ; une nouvelle connexion les reprend, sans rien redemander.

Une notification ouvre l'écran associé à sa page dans `src/components/push-notifications.tsx`. Le moteur est décrit dans [`notifications.md`](notifications.md).

## Les vibrations

Elles sont dans les composants de `@temply/ui-native` : un écran n'a rien à faire.

| Geste                              | Vibration        |
| ---------------------------------- | ---------------- |
| Appuyer sur un bouton ou une ligne | légère           |
| Changer d'onglet ou de choix       | sélection        |
| Action réussie ou échouée          | succès ou erreur |
| Bouton destructif                  | avertissement    |

Le simulateur ne vibre pas, il faut un vrai téléphone. iOS les coupe aussi en mode économie d'énergie. Le réglage « Vibrations » de l'app les éteint, sauf celle de l'interrupteur iOS, qui vient du système.

## Ajouter un panneau

Un panneau qui monte du bas est celui du système, avec son glissement pour fermer. C'est une route :

1. Créez le fichier de la route dans le dossier de l'onglet, avec `Sheet` comme contenu.
2. Ajoutez son nom à `sheets` dans le `TabStack` de l'onglet.
3. Ouvrez-le avec `router.push`, fermez-le avec `router.back`.

Il prend la hauteur de son contenu : pas de `flex: 1` dedans. L'exemple est `src/app/(app)/components/sheet.tsx`.

## Demander « Est-ce bien vous ? »

Une route de l'API protégée par `ConfirmedGuard` ouvre ce panneau toute seule (`src/app/identity.tsx`), puis la demande repart : l'écran n'a rien à faire. Si la personne le ferme, l'écran reçoit un 403, que `succeeded` (`src/lib/refusals.ts`) laisse sans message.

## Changer le style

1. Les couleurs et les arrondis : `packages/tokens/src/palette.ts`. Les espaces et les tailles de texte : `scale.ts`, à côté. Puis `pnpm tokens`.
2. Les composants : `packages/ui-native/src/components`. L'onglet « Composants » de l'app les montre tous.
3. Le nom, l'icône et l'identifiant : `apps/mobile/app.json`.
