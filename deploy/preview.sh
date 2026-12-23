#!/usr/bin/env bash
# Aperçus des pull requests, sur le serveur (guide : docs/deploy.md).
#
# Lancé toutes les deux minutes par deploy/systemd/temply-previews.timer. Il lit les
# pull requests ouvertes, met en ligne les images de leur dernier commit
# (`pr-<numéro>-<commit>`, poussées par preview.yml) et supprime les aperçus des
# autres, données comprises.
#
# C'est le serveur qui va chercher : aucune clé du serveur n'est chez GitHub, et
# ce script vient toujours de `main`. Une pull request n'apporte que des images,
# lancées avec les mêmes limites que la production, sur un réseau à part.
#
# Réglages dans previews.env, à côté de ce dossier : deploy/previews.env.example.
set -euo pipefail

APP=temply
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "${PREVIEWS_DIR:-/srv/$APP-previews}"
# shellcheck source=/dev/null
source previews.env
: "${GITHUB_REPOSITORY:?}" "${IMAGE_PREFIX:?}" "${PREVIEW_DOMAIN:?}"
MAX_PREVIEWS=${MAX_PREVIEWS:-3}
GITHUB_API=${GITHUB_API:-https://api.github.com}

exec 9>.sync.lock
flock -n 9 || exit 0

log() { printf '[aperçus] %s\n' "$*"; }

# Écrit la liste dans pulls.json. L'ETag évite d'user la limite de GitHub : une
# réponse inchangée ne compte pas. Le jeton passe par l'entrée standard.
fetch_pulls() {
  local status
  status=$(
    { [[ -z ${GITHUB_TOKEN:-} ]] || printf 'header = "Authorization: Bearer %s"\n' "$GITHUB_TOKEN"; } |
      curl -sS --max-time 30 -K - -o pulls.new -w '%{http_code}' \
        --etag-save etag.new --etag-compare etag \
        "$GITHUB_API/repos/$GITHUB_REPOSITORY/pulls?state=open&sort=updated&direction=desc&per_page=50"
  ) || return 1
  case $status in
    200) mv -f pulls.new pulls.json && mv -f etag.new etag ;;
    304) ;;
    *) log "GitHub répond $status" && return 1 ;;
  esac
}

# « numéro commit » des PR à montrer, jamais celles d'un fork.
wanted() {
  python3 -I - "$GITHUB_REPOSITORY" "$MAX_PREVIEWS" 3<pulls.json <<'PY'
import json, os, re, sys

repository, limit = sys.argv[1].lower(), int(sys.argv[2])
kept = []
for pull in json.load(os.fdopen(3)):
    head = pull["head"]
    source = (head.get("repo") or {}).get("full_name", "").lower()
    if source == repository and re.fullmatch(r"[0-9a-f]{40}", head["sha"]):
        kept.append(f"{int(pull['number'])} {head['sha'][:7]}")
print("\n".join(kept[:limit]))
PY
}

remove() {
  local dir=$1
  log "supprime $dir"
  (cd "$dir" && docker compose down -v --remove-orphans) || return 0
  docker images --format '{{.Repository}}:{{.Tag}}' |
    { grep -F -e "$IMAGE_PREFIX-api:$dir-" -e "$IMAGE_PREFIX-web:$dir-" || true; } |
    xargs -r docker image rm >/dev/null || true
  rm -rf -- "$dir"
}

write_env() {
  local number=$1
  (
    umask 077
    cat >"pr-$number/.env" <<EOF
IMAGE_PREFIX=$IMAGE_PREFIX
APP_URL=https://$APP-pr-$number.$PREVIEW_DOMAIN
POSTGRES_USER=preview
POSTGRES_PASSWORD=$(openssl rand -hex 32)
JWT_SECRET=$(openssl rand -hex 32)
SMTP_HOST=localhost
EMAIL_FROM=preview@example.com
APP_MEM_LIMIT=384m
DB_MEM_LIMIT=256m
EOF
  )
}

# Avant l'app : tant que les images ne sont pas là, l'aperçu actuel reste.
images_ready() {
  docker buildx imagetools inspect "$IMAGE_PREFIX-api:$1" >/dev/null 2>&1 &&
    docker buildx imagetools inspect "$IMAGE_PREFIX-web:$1" >/dev/null 2>&1
}

deploy() {
  local number=$1 version=pr-$1-$2 dir=pr-$1
  # Une version déjà essayée, réussie ou non, ne l'est pas deux fois.
  [[ $(cat "$dir/.tried" 2>/dev/null) != "$version" ]] || return 0
  images_ready "$version" || return 0
  mkdir -p "$dir"
  [[ -f $dir/.env ]] || write_env "$number"
  echo "$version" >"$dir/.tried"
  if APP_DIR=$PWD/$dir "$HERE/deploy.sh" preview "$version"; then
    log "https://$APP-pr-$number.$PREVIEW_DOMAIN montre $version"
  else
    log "$version ne démarre pas : $PWD/$dir/deploy.log"
  fi
}

# GitHub injoignable : rien ne change.
fetch_pulls || exit 1
list=$(wanted)

for dir in pr-*/; do
  [[ -d $dir ]] || continue
  number=${dir#pr-}
  grep -q "^${number%/} " <<<"$list" || remove "${dir%/}"
done
while read -r number commit; do
  [[ -z $number ]] || deploy "$number" "$commit" </dev/null
done <<<"$list"
