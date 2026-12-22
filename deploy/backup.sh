#!/bin/sh
# Nightly database backup (docs/go-live.md §backups, docs/deploy-cohost.md).
# Run from deploy/:
#   ./backup.sh            -> backups/momentum-YYYYMMDD-HHMMSS.dump
# Keeps BACKUP_KEEP_DAYS (default 14) days of dumps locally.
# Off-server copy (set one in deploy/.env or the cron environment):
#   BACKUP_RCLONE_REMOTE=remote:bucket/momentumdesk   (rclone copy)
#   BACKUP_RSYNC_TARGET=user@host:/path/              (rsync over SSH)
# Dead-man's switch: BACKUP_PING_URL is curled only after a verified dump
# (and off-server copy, when configured) succeeds.
set -eu
cd "$(dirname "$0")"
# Read only the backup settings from .env (never source it whole: values
# like EMAIL_FROM contain spaces and angle brackets).
if [ -f .env ]; then
  for var in BACKUP_KEEP_DAYS BACKUP_RCLONE_REMOTE BACKUP_RSYNC_TARGET BACKUP_PING_URL; do
    eval "current=\${$var:-}"
    if [ -z "$current" ]; then
      value=$(grep -E "^$var=" .env | tail -1 | cut -d= -f2- || true)
      [ -n "$value" ] && eval "$var=\$value" && export "$var"
    fi
  done
fi
mkdir -p backups
file="backups/momentum-$(date -u +%Y%m%d-%H%M%S).dump"
docker compose exec -T db sh -c 'pg_dump --format=custom --username "$POSTGRES_USER" "$POSTGRES_DB"' > "$file.partial"
# A dump that pg_restore cannot list is not a backup.
docker compose exec -T db pg_restore --list < "$file.partial" > /dev/null
mv "$file.partial" "$file"
sha256sum "$file" > "$file.sha256" 2>/dev/null || shasum -a 256 "$file" > "$file.sha256"
find backups -name 'momentum-*.dump' -mtime +"${BACKUP_KEEP_DAYS:-14}" -delete
find backups -name 'momentum-*.dump.sha256' -mtime +"${BACKUP_KEEP_DAYS:-14}" -delete
if [ -n "${BACKUP_RCLONE_REMOTE:-}" ]; then
  rclone copy "$file" "$BACKUP_RCLONE_REMOTE"
  rclone copy "$file.sha256" "$BACKUP_RCLONE_REMOTE"
elif [ -n "${BACKUP_RSYNC_TARGET:-}" ]; then
  rsync -az "$file" "$file.sha256" "$BACKUP_RSYNC_TARGET"
else
  echo "WARNING: no off-server backup target set (BACKUP_RCLONE_REMOTE / BACKUP_RSYNC_TARGET)." >&2
fi
if [ -n "${BACKUP_PING_URL:-}" ]; then
  curl -fsS -m 10 "$BACKUP_PING_URL" > /dev/null
fi
echo "$file"
