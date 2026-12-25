#!/bin/sh
# Deploys the current checkout (docs/go-live.md §8, docs/deploy-cohost.md).
# Migrations and grants run on their own first: if either fails, the running
# app and worker are left untouched and this script stops.
#
# Co-host safe: refuses to start when free disk is under MIN_FREE_GIB
# (default 5, matching the SchoolKit deploy preflight), and when APP_IMAGE
# is set it pulls the CI-built image instead of building on the server, so
# no build RAM spike ever competes with neighbours. Building locally is
# the fallback and runs niced, off-peak only on a shared box.
set -eu
cd "$(dirname "$0")"
APP_VERSION="${APP_VERSION:-$(git rev-parse --short HEAD)}"
export APP_VERSION
compose() { docker compose ${COMPOSE_ARGS:-} "$@"; }
# Shared-Caddy routing guard: recreating the app container drops its
# connection to the external Caddy network; restore it every deploy.
# shellcheck disable=SC1091
. ./caddy-network.sh

free_gib=$(df -Pk . | awk 'NR==2 {printf "%d", $4/1048576}')
if [ "$free_gib" -lt "${MIN_FREE_GIB:-5}" ]; then
  echo "Refusing to deploy: ${free_gib} GiB free, need ${MIN_FREE_GIB:-5} GiB." >&2
  echo "Free disk first (old images: docker image prune) — neighbours share this disk." >&2
  exit 1
fi

# Load APP_IMAGE (and only that) from .env if the shell did not set it.
if [ -z "${APP_IMAGE:-}" ] && [ -f .env ]; then
  APP_IMAGE=$(grep -E '^APP_IMAGE=' .env | tail -1 | cut -d= -f2- || true)
  export APP_IMAGE
fi

if [ -n "${APP_IMAGE:-}" ]; then
  echo "Pulling ${APP_IMAGE}:${APP_VERSION} (built in CI, not on this server)"
  compose pull app worker migrate
else
  echo "APP_IMAGE unset: building on this server (niced). On a co-hosted" >&2
  echo "box prefer the GHCR image; if you must build, do it off-peak." >&2
  nice -n 10 docker compose ${COMPOSE_ARGS:-} build
fi
compose up -d --wait db
compose run --rm migrate
compose run --rm grants
compose up -d --remove-orphans
connect_caddy_network "$(compose ps -q app 2>/dev/null || true)"
compose ps
