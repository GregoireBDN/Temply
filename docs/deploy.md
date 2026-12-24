# Mettre l'app en ligne

| Où             | Quand                                     | Accord  | Adresse                                |
| -------------- | ----------------------------------------- | ------- | -------------------------------------- |
| **Aperçu**     | à chaque pull request, 3 au plus          | non     | `https://temply-pr-<numéro>.<domaine>` |
| **Staging**    | à chaque arrivée sur `main`               | non     | `https://temply-staging.<domaine>`     |
| **Production** | quand un tag `vX.Y.Z` est posé sur `main` | **oui** | `https://temply.<domaine>`             |

Le staging et les aperçus offrent un **compte de démo** : un bouton de la page de connexion ouvre un compte partagé par tous, sans email ni mot de passe. Il est rempli de données inventées, et repart à neuf au premier visiteur de chaque jour : ce que les autres y ont changé disparaît, leurs sessions aussi. `deploy.sh` l'éteint en production (`DEMO_ACCOUNT`).

Tout est éteint au départ. Suivez les étapes 1 à 5 une fois ; ensuite, seule « Sortir une version » sert.

Il faut un serveur avec Docker (Compose 2.24.4 ou plus récent), un utilisateur `deploy`, Tailscale et un Caddy sur le réseau Docker `proxy`. Le repo `infra` décrit cette installation, commune à toutes les apps.

## 1. Préparer le serveur

```bash
sudo install -d -o deploy -g deploy -m 750 /srv/temply /srv/temply-staging
sudo -iu deploy
docker login ghcr.io      # une fois par serveur, jeton « classic » avec read:packages
```

Puis, dans **chacun** des deux dossiers, un `.env` copié de [`deploy/env.example`](../deploy/env.example), avec ses propres secrets (`openssl rand -hex 32`) :

```bash
cd /srv/temply            # puis /srv/temply-staging
umask 077 && nano .env
```

Vérifiez `IMAGE_PREFIX` : `ghcr.io/<propriétaire du repo, en minuscules>/temply`.

## 2. Donner une adresse à l'app

Dans le `Caddyfile` du repo `infra`, puis recharger Caddy :

```caddyfile
@temply host temply.example.com
handle @temply {
	reverse_proxy temply-web:3000
}
@temply-staging host temply-staging.example.com
handle @temply-staging {
	reverse_proxy temply-staging-web:3000
}
@temply-pr header_regexp pr Host ^temply-pr-([0-9]{1,6})\.example\.com$
handle @temply-pr {
	reverse_proxy temply-pr-{re.pr.1}-web:3000
}
```

Ajoutez aussi la base aux sauvegardes, dans `backups/apps.conf`, où `<base>` est `temply` :

```text
temply  /srv/temply/docker-compose.prod.yml  db  <base>  POSTGRES_USER  -  api
```

## 3. Protéger la production

Dans GitHub, **Settings › Environments** :

1. `production` : cochez **Required reviewers** et ajoutez-vous, laissez « Prevent self-review » décoché, et décochez « Allow administrators to bypass ». Dans **Deployment branches and tags**, autorisez `main` et `v*`.
2. `staging` : aucun accord demandé, la branche `main` seulement.
3. Dans les deux : les secrets `TS_OAUTH_CLIENT_ID` et `TS_OAUTH_SECRET` (un client OAuth Tailscale, tag `tag:ci`) et la variable `APP_URL`.

Si `production` n'exige l'accord de personne, le workflow s'arrête avant toute mise en ligne.

> **Repo privé** : GitHub ne propose « Required reviewers » que sur les repos publics, hors offre Enterprise ([documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)). La mise en production se lance alors à la main sur le serveur, voir « À la main ».

## 4. Allumer

**Settings › Secrets and variables › Actions › Variables** :

| Variable         | Valeur                                       |
| ---------------- | -------------------------------------------- |
| `DEPLOY_HOST`    | le nom du serveur sur Tailscale, comme `vps` |
| `PREVIEW_DOMAIN` | le domaine des aperçus, si vous en voulez    |

Lancez ensuite **Actions › Staging › Run workflow**, et ouvrez l'adresse du staging.

## 5. Allumer les aperçus (facultatif)

Deux façons, jamais les deux sur un même serveur :

- **Avec l'app [Aperçus](https://github.com/GregoireBDN/apercus)**, quand le serveur l'a déjà (un seul lanceur et un seul panneau pour plusieurs apps) : rien à installer ici. Aperçus lit [`docker-compose.preview.yml`](../docker-compose.preview.yml) sur `main` et lance les images que `preview.yml` pousse ; il suffit que l'app y ait son fichier `projects/<nom>.conf` et que la variable `PREVIEW_DOMAIN` soit remplie.
- **Avec le lanceur de ce repo**, sur un serveur sans Aperçus :

```bash
sudo install -d -o deploy -g deploy -m 750 /srv/temply-previews
docker network create previews    # s'il n'existe pas ; Caddy doit le rejoindre aussi
```

Copiez [`deploy/previews.env.example`](../deploy/previews.env.example) dans `/srv/temply-previews/previews.env` (`chmod 600`) et remplissez-le. Relancez le staging, qui y installe le lanceur, puis :

```bash
cd /srv/temply-previews
sudo cp deploy/systemd/temply-previews.* /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now temply-previews.timer
```

## Sortir une version

```bash
git switch main && git pull
git tag v1.2.0 && git push origin v1.2.0
```

GitHub vérifie que les contrôles du commit sont verts, construit les images, puis attend : **Actions › Release › Review deployments › Approve**.

- **Troisième chiffre** (`1.2.0` → `1.2.1`) : des corrections.
- **Deuxième** (`1.2.0` → `1.3.0`) : une nouveauté ou une migration.
- **Premier** : une étape à faire à la main sur le serveur.

Une nouvelle variable obligatoire s'ajoute au `.env` du serveur **avant** le tag.

## Revenir en arrière

Si la nouvelle version ne répond pas, la précédente revient toute seule et le workflow échoue. Pour revenir plus tard : **Actions › Release › Run workflow**, avec l'ancien tag.

La base, elle, ne revient pas en arrière. Une migration doit donc convenir aussi à la version d'avant : ajouter d'abord, supprimer dans une version suivante.

## À la main

En tant que `deploy`, sur le serveur :

```bash
cd /srv/temply
docker compose ps                 # l'état
docker compose logs -f api        # le journal
tail -50 deploy.log               # les mises en ligne
releases/v1.2.0/deploy/deploy.sh production v1.2.0   # une des 10 dernières versions
```

Une version jamais mise en ligne n'a pas encore son dossier dans `releases/`. Copiez-y `deploy/` et les deux fichiers `docker-compose.prod.yml` et `docker-compose.server.yml` du tag.

## Ce qui protège le serveur

- L'API et le web tournent sans root, sur un disque en lecture seule, avec une mémoire limitée. Aucun port n'est ouvert, et la base n'a pas accès à internet.
- Trivy refuse une image qui contient une faille grave et corrigeable.
- Le code d'une pull request n'atteint le serveur que sous forme d'images, sur un réseau séparé de la production, et jamais depuis un fork.
- `deploy/test-deploy.sh` rejoue tout cela dans la CI : première mise en ligne, migration ratée, version cassée, aperçu ouvert puis fermé.
