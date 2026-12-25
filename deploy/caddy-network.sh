#!/bin/sh
# Co-host routing guard (docs/deploy-cohost.md).
#
# On the shared VPS, SchoolKit's Caddy container reverse-proxies to the
# MomentumDesk app container over the external school-kit_default Docker
# network using the alias momentumdesk-app. Recreating the app container
# (every deploy) drops that manual network connection, which would
# silently break public routing while local health stays green.
# deploy.sh calls this after `compose up` so the connection is restored
# idempotently on every deploy.
#
# Safe everywhere else: if the external network or the app container is
# absent (standalone VPS, CI, a fresh box), this is a no-op.
# Override with CADDY_NETWORK / CADDY_NETWORK_ALIAS; set
# CADDY_NETWORK=none to disable explicitly.
connect_caddy_network() {
  _container="${1:-}"
  _network="${CADDY_NETWORK:-school-kit_default}"
  _alias="${CADDY_NETWORK_ALIAS:-momentumdesk-app}"

  if [ "$_network" = "none" ] || [ -z "$_network" ]; then
    echo "Caddy network reconnect disabled (CADDY_NETWORK=${_network:-empty})."
    return 0
  fi
  if [ -z "$_container" ]; then
    echo "Caddy network reconnect skipped: app container not found."
    return 0
  fi
  if ! docker network inspect "$_network" >/dev/null 2>&1; then
    echo "Caddy network reconnect skipped: network ${_network} not present (standalone?)."
    return 0
  fi
  _networks=$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$_container" 2>/dev/null || true)
  case " ${_networks} " in
    *" ${_network} "*)
      echo "App container already on ${_network} (alias ${_alias})."
      return 0
      ;;
  esac
  docker network connect --alias "$_alias" "$_network" "$_container"
  echo "Connected app container to ${_network} as ${_alias} for shared Caddy."
}
