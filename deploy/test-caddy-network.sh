#!/bin/sh
# Shell-logic tests for caddy-network.sh using a fake `docker` on PATH.
# Run: sh deploy/test-caddy-network.sh
set -eu
cd "$(dirname "$0")"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
LOG="$TMP/docker.log"
export FAKE_DOCKER_LOG="$LOG"

cat > "$TMP/docker" <<'FAKE'
#!/bin/sh
echo "$@" >> "$FAKE_DOCKER_LOG"
case "$1 $2" in
  "network inspect") [ "${FAKE_NETWORK_EXISTS:-1}" = "1" ] ;;
  "inspect -f") echo "${FAKE_CONTAINER_NETWORKS:-momentumdesk_default }" ;;
  "network connect") exit 0 ;;
  *) exit 0 ;;
esac
FAKE
chmod +x "$TMP/docker"
PATH="$TMP:$PATH"
export PATH

# shellcheck disable=SC1091
. ./caddy-network.sh

fail() { echo "FAIL: $1" >&2; exit 1; }

# 1. Network present, container not connected -> connect with alias.
: > "$LOG"; FAKE_NETWORK_EXISTS=1 FAKE_CONTAINER_NETWORKS="momentumdesk_default " connect_caddy_network app123 >/dev/null
grep -q "network connect --alias momentumdesk-app school-kit_default app123" "$LOG" || fail "expected connect call"

# 2. Already connected -> no connect call (idempotent).
: > "$LOG"; FAKE_NETWORK_EXISTS=1 FAKE_CONTAINER_NETWORKS="momentumdesk_default school-kit_default " connect_caddy_network app123 >/dev/null
grep -q "network connect" "$LOG" && fail "must not reconnect when already connected" || true

# 3. Network absent (standalone) -> skip, no connect, success.
: > "$LOG"; FAKE_NETWORK_EXISTS=0 connect_caddy_network app123 >/dev/null
grep -q "network connect" "$LOG" && fail "must skip when network absent" || true

# 4. Container absent -> skip before touching docker network.
: > "$LOG"; connect_caddy_network "" >/dev/null
[ -s "$LOG" ] && fail "must not call docker without a container" || true

# 5. Explicit disable.
: > "$LOG"; CADDY_NETWORK=none connect_caddy_network app123 >/dev/null
[ -s "$LOG" ] && fail "CADDY_NETWORK=none must disable" || true

echo "caddy-network: all 5 scenarios passed"
