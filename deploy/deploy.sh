#!/usr/bin/env bash
# Met une version en ligne sur le serveur (guide : docs/deploy.md).
#
#   deploy.sh production vX.Y.Z
#   deploy.sh staging sha-<commit>
#   deploy.sh preview pr-<numéro>-<commit>
#
# Lancé par l'utilisateur `deploy`, avec les fichiers compose de la version à
# côté de ce script (`..`) et le `.env` dans le dossier de l'app (APP_DIR).
# Étapes : télécharger les images, appliquer les migrations, démarrer, attendre
# que tout réponde. Au moindre échec, la version d'avant est remise en marche.
# Une migration appliquée reste : elle doit convenir aussi à la version d'avant.
set -euo pipefail

APP=temply
COMPOSE_FILES=(docker-compose.prod.yml docker-compose.server.yml)
HEALTH_TIMEOUT=${HEALTH_TIMEOUT:-180}
SOURCE=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

usage() {
  sed -n '4,6s/^# *//p' "${BASH_SOURCE[0]}" >&2
  exit 2
}
log() { printf '[deploy %s] %s\n' "$(date -u +%FT%TZ)" "$*"; }

(($# == 2)) || usage
mode=$1 version=$2
case $mode in
  production) pattern='^v[0-9]+\.[0-9]+\.[0-9]+$' project=$APP network=proxy ;;
  staging) pattern='^sha-[0-9a-f]{7}$' project=$APP-staging network=proxy ;;
  # Le code d'une PR n'a pas été relu : jamais sur le réseau de la production.
  preview) pattern='^pr-[0-9]+-[0-9a-f]{7}$' project=$APP-${version%-*} network=previews ;;
  *) usage ;;
esac
[[ $version =~ $pattern ]] || usage

# Le compte de démo est ouvert à tous : jamais en production.
demo=true
if [[ $mode == production ]]; then demo=false; fi

cd "${APP_DIR:-/srv/$project}"
[[ -f .env ]] || { echo "$PWD/.env manque (docs/deploy.md)" >&2; exit 1; }

exec 9>.deploy.lock
flock -n 9 || { echo 'une mise en ligne est déjà en cours' >&2; exit 1; }

# Une connexion SSH coupée n'arrête pas une mise en ligne à moitié faite.
trap '' HUP
exec > >(trap '' HUP; tee -p -a deploy.log) 2>&1

# Réécrit les lignes que ce script gère, sans toucher aux autres. COMPOSE_FILE
# fait marcher `docker compose ps` à la main dans ce dossier.
set_env() {
  local tmp
  tmp=$(umask 077 && mktemp .env.XXXXXX)
  grep -vE '^(APP_VERSION|COMPOSE_PROJECT_NAME|COMPOSE_FILE|PROXY_NETWORK|DEMO_ACCOUNT)=' .env >"$tmp" || true
  cat >>"$tmp" <<EOF
APP_VERSION=$1
COMPOSE_PROJECT_NAME=$project
COMPOSE_FILE=$(IFS=:; echo "${COMPOSE_FILES[*]}")
PROXY_NETWORK=$network
DEMO_ACCOUNT=$demo
EOF
  mv -f "$tmp" .env
}

previous=$(sed -n 's/^APP_VERSION=//p' .env | tail -n 1)
started=false

fail() {
  log "ÉCHEC : $1"
  if [[ -z $previous ]]; then
    # Première mise en ligne : rien à remettre. Les données restent.
    docker compose down --remove-orphans || true
    set_env ''
    log "$version n'est pas en ligne"
    exit 1
  fi
  for file in "${COMPOSE_FILES[@]}"; do mv -f "$file.prev" "$file"; done
  set_env "$previous"
  if [[ $started == true ]]; then
    docker compose up -d --remove-orphans --wait --wait-timeout "$HEALTH_TIMEOUT" ||
      { log "$previous ne redémarre pas non plus : à regarder à la main"; exit 1; }
  fi
  log "$previous est toujours en ligne"
  exit 1
}

log "$project : ${previous:-rien} → $version"
for file in "${COMPOSE_FILES[@]}"; do
  if [[ -n $previous ]]; then cp -p "$file" "$file.prev"; fi
  cp "$SOURCE/$file" "$file.new"
  mv -f "$file.new" "$file"
done
set_env "$version"

docker compose config --quiet || fail 'configuration refusée'
docker compose pull --quiet || fail 'téléchargement des images'
# La version d'avant tourne encore : une migration ratée ne coupe rien.
docker compose run --rm -T migrate || fail 'migrations'
started=true
docker compose up -d --remove-orphans --wait --wait-timeout "$HEALTH_TIMEOUT" ||
  { docker compose logs --tail=50 api web || true; fail 'la nouvelle version ne répond pas'; }

for file in "${COMPOSE_FILES[@]}"; do rm -f "$file.prev"; done
log "$version est en ligne"

# Les images plus anciennes que la précédente prennent de la place pour rien. Un
# retour plus loin les télécharge de nouveau.
prefix=$(sed -n 's/^IMAGE_PREFIX=//p' .env | tail -n 1)
kind=v
if [[ $mode != production ]]; then kind=${version%-*}-; fi
docker images --format '{{.Repository}}:{{.Tag}}' |
  { grep -F -e "$prefix-api:$kind" -e "$prefix-web:$kind" || true; } |
  { grep -vE ":(${version//./\\.}|${previous//./\\.})\$" || true; } |
  xargs -r docker image rm >/dev/null 2>&1 || true
