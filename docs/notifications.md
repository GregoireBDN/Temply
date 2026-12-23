# Notifications

L'app prévient chaque personne sur ses appareils et par email. Chacun choisit, dans Réglages › Notifications, ce qu'il reçoit, par où, et ses heures calmes (22 h à 8 h au départ).

## En envoyer une

```ts
await this.notifications.notify('new_sign_in', {
  title: 'Nouvelle connexion',
  body: 'Safari · iPhone',
  url: '/profile',
})
```

`NotificationService` vient de `#/notification`. Dans une requête, la notification va à la personne connectée. Dans une tâche de fond, entourez l'appel de `DatabaseService.asOwner(userId, ...)`.

Si la requête échoue, rien ne part. Sinon l'envoi suit en une dizaine de secondes, ou à la fin des heures calmes.

Le texte s'affiche sur un écran verrouillé : n'y mettez rien de privé.

## Ajouter un type

1. Une ligne dans `apps/api/src/notification/notification-kinds.ts`, avec ses réglages de départ.
2. Son nom dans `apps/web/src/components/notifications/kinds.ts`.
3. L'appel à `notify` là où la chose arrive.

Aucune migration n'est nécessaire. Le type apparaît seul dans les réglages.

## Ce qui est garanti

- **Heures calmes** : rien ne part pendant, ni push ni email, même pour la sécurité du compte. Elles suivent le fuseau horaire de l'appareil qui les a réglées.
- **Type coupé** : il ne part nulle part, même s'il est coupé pendant qu'une notification attend. Seul l'email « Sécurité du compte » ne se coupe pas.
- **Une seule fois** : une notification est retirée de la file avant de partir. Un envoi raté n'est pas retenté.
- **Déconnexion** : un appareil ne reçoit plus rien dès que sa session se termine, quelle qu'en soit la raison.
- **Email** : seulement à une adresse confirmée.

## Dans le navigateur

Rien à configurer : les clés du push viennent de `JWT_SECRET`. Si ce secret change, chacun doit réactiver ses notifications.

- Sur iPhone et iPad, il faut d'abord ajouter l'app à l'écran d'accueil.
- Avec `pnpm dev`, il n'y a pas de push : le service worker n'existe que dans l'app construite (`pnpm --filter @temply/web build`).
- Il faut une adresse en `https`, sauf sur `localhost`.
- Le serveur doit pouvoir joindre les services de push de Google, Apple, Mozilla et Microsoft, listés dans `push-services.ts`.
