#!/usr/bin/env bash
# Construit les images de production, les démarre sur une base vide et crée un
# compte. Lancé par la CI à chaque pull request ; marche aussi en local, avec
# le port 3000 libre. Efface tout à la fin.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

export POSTGRES_USER=smoke POSTGRES_PASSWORD=smoke POSTGRES_DB=smoke
export JWT_SECRET=smoke-secret-used-by-this-test-only
export APP_URL=http://localhost:3000
export SMTP_HOST=mailpit SMTP_PORT=1025 EMAIL_FROM=smoke@example.com

compose() {
  docker compose -p app-smoke --env-file /dev/null \
    -f docker-compose.prod.yml -f deploy/smoke.compose.yml "$@"
}

clean() {
  local status=$?
  if ((status != 0)); then compose logs --tail=100 || true; fi
  compose down -v --remove-orphans >/dev/null 2>&1 || true
  exit "$status"
}
trap clean EXIT

# expect STATUS LABEL CURL-ARGS...
expect() {
  local wanted=$1 label=$2 got
  shift 2
  got=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$@") || true
  if [[ $got != "$wanted" ]]; then
    echo "✗ $label : $got au lieu de $wanted" >&2
    return 1
  fi
  echo "✓ $label"
}

compose build
compose up -d --wait --wait-timeout 120

login="\"email\":\"smoke@example.com\",\"password\":\"Aa1-$(openssl rand -hex 12)\""
json=(-H 'Content-Type: application/json')
expect 200 "le web, l'API et la base répondent" http://localhost:3000/api/health
expect 200 'le web affiche la page de connexion' http://localhost:3000/auth
expect 201 'un compte se crée' "${json[@]}" \
  -d "{\"name\":\"Smoke\",$login}" \
  http://localhost:3000/api/auth/register
expect 200 'ce compte se connecte' "${json[@]}" \
  -d "{$login}" \
  http://localhost:3000/api/auth/login

compose run --rm migrate
expect 200 "l'API répond après une deuxième migration" \
  http://localhost:3000/api/health
