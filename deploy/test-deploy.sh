#!/usr/bin/env bash
# Essaie deploy.sh et preview.sh pour de vrai, sur cette machine, avec un
# registre d'images local et une fausse liste de pull requests. Se lance après
# deploy/smoke.sh, qui construit les images. Efface tout à la fin.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

APP=temply
work=$(mktemp -d)
registry=localhost:5055/$APP
export HEALTH_TIMEOUT=60
servers=()
networks=()

clean() {
  local status=$?
  for project in "$APP" "$APP-staging" "$APP-pr-7"; do
    docker compose -p "$project" down -v --remove-orphans >/dev/null 2>&1 || true
  done
  for id in "${servers[@]}"; do kill "$id" 2>/dev/null || true; done
  docker rm -f "$APP-test-registry" >/dev/null 2>&1 || true
  for name in "${networks[@]}"; do docker network rm "$name" >/dev/null || true; done
  docker images --format '{{.Repository}}:{{.Tag}}' "$registry-*" | xargs -r docker image rm >/dev/null 2>&1 || true
  if ((status != 0)); then tail -n 60 "$work"/*/deploy.log "$work"/previews/pr-*/deploy.log 2>/dev/null || true; fi
  rm -rf "$work"
  exit "$status"
}
# Le nettoyage efface les volumes du projet : jamais ceux de quelqu'un.
mine="label=com.docker.compose.project=$APP"
if [[ -n $(docker ps -aq --filter "$mine")$(docker volume ls -q --filter "$mine") ]]; then
  echo "un projet Docker $APP existe déjà ici, l'essai effacerait ses données" >&2
  exit 1
fi
trap clean EXIT

ok() { echo "✓ $1"; }
die() { echo "✗ $1" >&2; exit 1; }

# image_of PROJECT SERVICE — l'image du conteneur en marche.
image_of() {
  docker ps --filter "label=com.docker.compose.project=$1" \
    --filter "label=com.docker.compose.service=$2" --format '{{.Image}}'
}
push() {
  docker tag "$APP-api" "$registry-api:$1" && docker push -q "$registry-api:$1" >/dev/null
  docker tag "$APP-web" "$registry-web:$1" && docker push -q "$registry-web:$1" >/dev/null
}
# push_broken VERSION LIGNE — une version dont l'API est abîmée.
push_broken() {
  push "$1"
  printf 'FROM %s-api\n%s\n' "$APP" "$2" | docker build -q -t "$registry-api:$1" - >/dev/null
  docker push -q "$registry-api:$1" >/dev/null
}
new_env() {
  mkdir -p "$1"
  cat >"$1/.env" <<EOF
IMAGE_PREFIX=$registry
APP_URL=https://app.example.com
POSTGRES_USER=test
POSTGRES_PASSWORD=test
JWT_SECRET=used-by-this-test-only
SMTP_HOST=localhost
EMAIL_FROM=test@example.com
EOF
}
deploy() { APP_DIR=$work/$1 deploy/deploy.sh "$1" "$2" >/dev/null 2>&1; }

docker run -d --name "$APP-test-registry" -p 5055:5000 registry:2 >/dev/null
for name in proxy previews; do
  docker network inspect "$name" >/dev/null 2>&1 && continue
  docker network create "$name" >/dev/null
  networks+=("$name")
done

push v1.0.0
push v1.0.3
push v1.0.4
push_broken v1.0.1 'CMD ["node", "-e", "process.exit(1)"]'
push_broken v1.0.2 'RUN ["node", "-e", "0"]
USER root
RUN rm dist/database/migrate.js
USER node'
new_env "$work/production"
# Un .env recopié du staging n'ouvre pas la production.
echo 'DEMO_ACCOUNT=true' >>"$work/production/.env"

deploy production sha-abc1234 && die 'la production accepte un commit'
deploy staging v1.0.0 && die 'le staging accepte une version'
ok 'chaque environnement refuse les versions des autres'

deploy production v1.0.0 || die 'première mise en ligne'
[[ $(image_of "$APP" web) == "$registry-web:v1.0.0" ]] || die "v1.0.0 n'est pas en ligne"
docker run --rm --network proxy "$APP-api" node -e \
  "fetch('http://$APP-web:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" ||
  die 'le web ne répond pas sur le réseau partagé'
[[ $(docker ps --filter "$mine" --format '{{.Ports}}') != *'->'* ]] || die 'un port est ouvert'
demo() { docker exec "$1-api-1" printenv DEMO_ACCOUNT; }
[[ $(demo "$APP") == false ]] || die 'la production offre le compte de démo'
ok 'une première version se met en ligne, sans port ouvert'

users() { docker exec "$APP-db-1" sh -c 'psql -U test -d "$POSTGRES_DB" -Atc "$1"' sh "$1"; }
users "insert into users (email, name) values ('a@example.com', 'A')" >/dev/null
started=$(docker inspect -f '{{.State.StartedAt}}' "$APP-api-1")
deploy production v1.0.2 && die 'une migration ratée passe'
[[ $(docker inspect -f '{{.State.StartedAt}}' "$APP-api-1") == "$started" ]] || die "l'API a été coupée"
ok 'une migration ratée ne coupe rien'

deploy production v1.0.1 && die 'une version cassée passe'
[[ $(image_of "$APP" api) == "$registry-api:v1.0.0" ]] || die "v1.0.0 n'est pas revenue"
grep -qx 'APP_VERSION=v1.0.0' "$work/production/.env" || die '.env garde la version cassée'
[[ $(users 'select count(*) from users') == 1 ]] || die 'les données ont changé'
deploy production v1.0.3 || die 'une version suivante'
deploy production v1.0.4 || die 'encore une version'
[[ $(docker images --format '{{.Tag}}' "$registry-web" | grep '^v' | sort | xargs) == 'v1.0.3 v1.0.4' ]] ||
  die "les vieilles images restent"
ok 'une version cassée laisse la place à la précédente, données gardées'

# Trois pull requests : la nôtre, celle d'un fork, une sans images.
previews=$work/previews
mkdir -p "$previews" "$work/api/repos/me/app"
commit=$(printf 'a%.0s' {1..40})
pull() { printf '{"number":%s,"head":{"sha":"%s","repo":{"full_name":"%s"}}}' "$@"; }
printf '[%s,%s,%s]' "$(pull 7 "$commit" me/app)" "$(pull 8 "$commit" fork/app)" \
  "$(pull 9 "$commit" me/app)" >"$work/api/repos/me/app/pulls"
python3 -m http.server 5056 --bind 127.0.0.1 --directory "$work/api" >/dev/null 2>&1 &
servers+=($!)
cat >"$previews/previews.env" <<EOF
GITHUB_REPOSITORY=me/app
IMAGE_PREFIX=$registry
PREVIEW_DOMAIN=example.com
GITHUB_API=http://127.0.0.1:5056
EOF
push pr-7-aaaaaaa
push pr-8-aaaaaaa
sync() { PREVIEWS_DIR=$previews deploy/preview.sh >"$work/sync.log" 2>&1 || { cat "$work/sync.log"; die 'preview.sh'; }; }
sync
[[ $(image_of "$APP-pr-7" web) == "$registry-web:pr-7-aaaaaaa" ]] || { cat "$work/sync.log"; die "l'aperçu 7 ne tourne pas"; }
[[ ! -e $previews/pr-8 && ! -e $previews/pr-9 ]] || die 'un fork ou une PR sans images a un aperçu'
[[ $(docker inspect "$APP-pr-7-web-1" --format '{{json .NetworkSettings.Networks}}') != *'"proxy"'* ]] ||
  die "l'aperçu est sur le réseau de la production"
[[ $(demo "$APP-pr-7") == true ]] || die "l'aperçu n'a pas de compte de démo"
ok "une pull request a son aperçu, à l'écart de la production, un fork non"

echo '[]' >"$work/api/repos/me/app/pulls"
sync
[[ ! -e $previews/pr-7 && -z $(docker volume ls -q --filter "name=$APP-pr-7") ]] || die "l'aperçu fermé reste"
[[ -z $(docker images -q "$registry-web:pr-7-aaaaaaa") ]] || die "l'image de l'aperçu fermé reste"
ok 'une pull request fermée perd son aperçu et ses données'
