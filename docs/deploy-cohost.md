# Co-hosting MomentumDesk on the SchoolKit / BetGenius VPS

Decision (Voclain, 23 Dec 2026): MomentumDesk starts **co-hosted on the
existing Contabo Cloud VPS 6** (6 vCPU / 12 GB RAM / 100 GB NVMe / 4 GB
swap) that already runs SchoolKit and BetGenius, and moves to its own VPS
when it outgrows the box (triggers at the end). Domain:
`momentumdesk.app` (Vercel registrar/DNS) — a global product, not
Nigeria-only; `momentumdesk.ng` is an optional defensive registration
that would only redirect to `.app`.

This runbook is written so MomentumDesk can never hurt its neighbours:
hard resource caps, loopback-only port, its own directory / compose
project / network / volumes / database, image built in CI (never on the
box), and the shared Caddy touched only by adding two site blocks.

## Resource budget (pilot)

| Tenant | Steady RAM | Hard cap |
|---|---|---|
| SchoolKit (existing) | ~5–6 GB busy | existing limits |
| BetGenius (existing) | ~1.5 GB | existing hard limits |
| MomentumDesk app | 300–600 MB | **768 MB / 1.0 CPU** |
| MomentumDesk worker | 150–300 MB | **512 MB / 0.5 CPU** |
| MomentumDesk Postgres | 200–500 MB | **768 MB / 1.0 CPU** |
| **Total steady** | **~7.7–9.4 GB of 12 GB** | MomentumDesk caps sum to 2 GB |

Caps live in `deploy/compose.yaml` (`deploy.resources.limits`), logs
rotate at 10 MB × 3 per service, Postgres is pilot-tuned
(`shared_buffers=128MB`, `max_connections=50`). The build is the only
RAM spike that matters, and it happens in GitHub Actions
(`.github/workflows/image.yml` → GHCR; proposed workflow in `deploy/image-workflow.example.yml` — see note below), not on this server.

## Layout on the server

Everything MomentumDesk lives apart from SchoolKit/BetGenius:

```text
/opt/momentumdesk/            # git checkout (this repo)
/opt/momentumdesk/deploy/.env # secrets, chmod 600, server only
Docker compose project:  momentumdesk   (name: in compose.yaml)
Network/volumes:         momentumdesk_default, momentumdesk_pgdata
App port:                127.0.0.1:3100 only (APP_HOST_PORT)
Postgres:                not published, ever
```

No shared database, no shared volumes, no shared `.env`. Deleting
`/opt/momentumdesk` plus `docker compose -p momentumdesk down -v`
removes MomentumDesk without touching the neighbours.

## One-time setup

### 1. DNS in Vercel (Voclain)

`momentumdesk.app` DNS is at Vercel. Replace the Vercel A records:

| Record | Name | Value |
|---|---|---|
| A | `@` | `<VPS IPv4>` |
| A | `www` | `<VPS IPv4>` |
| AAAA | `@`, `www` | `<VPS IPv6>` (only if the VPS has working IPv6) |
| TXT | `@` | Resend SPF record (shown in Resend) |
| TXT/CNAME | DKIM host | Resend DKIM record (shown in Resend) |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:<monitored mailbox>` |

Lower the TTL to 300s a day before any future move (see exit plan).
`app.momentumdesk.app` is not used by the app; remove its record or
leave it — nothing answers there.

### 2. Image access (GHCR)

> **Maintainer step (one time):** the Muse GitHub App cannot create
> workflow files (GitHub returned 403 on push), so Voclain creates
> `.github/workflows/image.yml` by copying
> `deploy/image-workflow.example.yml` verbatim (GitHub web UI: Add file →
> Create new file), then merges. Until that lands, deploys use the niced
> local-build fallback in `deploy.sh`, off-peak only.

CI pushes `ghcr.io/voclain1/momentum-desk:<short-sha>` and `:latest` on
every merge to `main`. The server pulls; it never builds. One of:

- Make the GHCR package public (repo is public; the image contains no
  secrets — build secrets are not baked in), **or**
- `docker login ghcr.io` on the server with a fine-grained PAT that has
  only `read:packages`.

### 3. Checkout + secrets (server only)

```bash
sudo mkdir -p /opt/momentumdesk && sudo chown "$USER" /opt/momentumdesk
git clone https://github.com/Voclain1/momentum-desk.git /opt/momentumdesk
cd /opt/momentumdesk/deploy
cp .env.example .env && chmod 600 .env
# Fill .env per docs/go-live.md §7, plus:
#   APP_IMAGE=ghcr.io/voclain1/momentum-desk
#   APP_HOST_PORT=3100            (check free: ss -tlnp | grep 3100)
#   BACKUP_RCLONE_REMOTE=...      (or BACKUP_RSYNC_TARGET=...)
#   BACKUP_PING_URL=...           (dead-man's switch)
```

Secrets are generated on the server (`openssl rand …`, go-live §5) and
never leave it. Nothing secret goes in git, chat, or the Caddyfile.

### 4. Shared Caddy: add two blocks, touch nothing else

The existing Caddy owns 80/443 for SchoolKit/BetGenius. MomentumDesk's
own Caddy service is behind the `standalone` compose profile and must
**not** be started here. Instead append to the shared Caddyfile:

```caddyfile
momentumdesk.app {
	encode zstd gzip
	header Strict-Transport-Security "max-age=31536000; includeSubDomains"
	request_body {
		max_size 6MB
	}
	reverse_proxy 127.0.0.1:3100 {
		flush_interval -1
	}
}

www.momentumdesk.app {
	redir https://momentumdesk.app{uri} permanent
}
```

Safe sequence — back up, validate, **reload (never restart)** so
SchoolKit/BetGenius connections are not dropped:

```bash
cp Caddyfile Caddyfile.bak-$(date +%F)
# append the two blocks above
caddy validate --config Caddyfile
caddy reload --config Caddyfile   # or: docker exec <caddy> caddy reload --config /etc/caddy/Caddyfile
curl -I https://schoolkit.ng https://betgenius.ng   # neighbours still up
```

If validation fails, restore the backup and reload again; do not debug
against the live file.

### 5. First deploy

```bash
cd /opt/momentumdesk/deploy
./deploy.sh        # disk preflight → pull image → migrate → grants → up
curl -s https://momentumdesk.app/api/health?strict=1
```

`deploy.sh` refuses to run under 5 GiB free disk (same preflight as the
SchoolKit deploy) and leaves the running app untouched if migrations
fail. Then work the go-live §10 verification list (magic link, invite,
worker heartbeat, Sentry test event, Paystack test payment).

### 6. Backups + alerting

```bash
crontab -e   # paste deploy/backup.cron.example (02:17 UTC nightly)
./backup.sh  # prove it once by hand; check the off-server copy landed
```

`backup.sh` verifies each dump with `pg_restore --list`, writes a
SHA-256 sidecar, copies off-server (rclone or rsync), and only then
pings `BACKUP_PING_URL`. A backup that stays on this disk is not a
backup — the disk is shared with two other businesses.

Uptime: external monitor (UptimeRobot/Better Stack free tier) on
`https://momentumdesk.app/api/health?strict=1` every 5 minutes,
alerting Voclain. `strict=1` also proves the worker heartbeat is fresh.
Sentry DSN in `.env` for error alerts (go-live §4).

## Every deploy after that

```bash
cd /opt/momentumdesk && git pull
cd deploy && ./deploy.sh
curl -s https://momentumdesk.app/api/health?strict=1
docker image prune -f   # keep disk honest; neighbours share it
```

Rollback: `APP_VERSION=<previous-short-sha> ./deploy.sh` (image already
in GHCR). Migrations are forward-only; if a migration itself must be
undone, restore the pre-deploy backup per `docs/runbooks.md`.

Never on this box: `docker compose build` during school hours (the
fallback build in `deploy.sh` is niced, but CI pull is the plan),
publishing Postgres, starting the `standalone` Caddy profile, or
editing SchoolKit/BetGenius compose/Caddy blocks from MomentumDesk work.

## Deploy routing guard (shared Caddy network)

SchoolKit's Caddy container reaches the MomentumDesk app over the
external `school-kit_default` Docker network as `momentumdesk-app`.
Recreating the app container on deploy drops that connection, so
`deploy.sh` now restores it idempotently after every `compose up`
(`deploy/caddy-network.sh`, logic tests in
`deploy/test-caddy-network.sh`). It is a no-op when the network or
container is absent (standalone box) and can be disabled with
`CADDY_NETWORK=none` in `deploy/.env`. After deploying, still verify
public routing, not just local health:

```bash
curl -s "https://momentumdesk.app/api/health?strict=1"
curl -sI https://schoolkit.ng | head -1
curl -sI https://betgenius.ng | head -1
```

## Watch: upgrade / move triggers

Check weekly (`docker stats`, `df -h`, `free -m`, Sentry, uptime):

| Signal | Trigger | Action |
|---|---|---|
| RAM | sustained >80% (9.6 GB) or swap in daily use | upgrade VPS tier or move MomentumDesk out |
| Disk | <20% free, or deploy preflight (<5 GiB) trips | prune images/backups; if structural, move out |
| CPU/latency | SchoolKit or MomentumDesk p95 visibly degrades at peak | move MomentumDesk to its own VPS |
| Pilot scale | >10 businesses / >50 users / charging money | own VPS before charging |
| Neighbour incident | any OOM/disk-full involving MomentumDesk | move out, no second chance |

## Exit plan: move to a separate VPS

Designed to be boring because everything is already isolated:

1. Provision the new VPS; clone repo; copy `deploy/.env` securely
   (scp, then chmod 600); set `COMPOSE_PROFILES=standalone` there so
   MomentumDesk runs its own Caddy from `deploy/Caddyfile`.
2. Lower DNS TTL to 300s at Vercel a day ahead.
3. Maintenance window: stop worker, final `./backup.sh`, copy the dump
   to the new box, restore (`pg_restore` per runbooks), start stack,
   verify `?strict=1` via hosts-file override.
4. Flip the Vercel A/AAAA records to the new IP; watch health + Sentry.
5. Keep the old stack stopped-but-present for a week as rollback, then
   `docker compose -p momentumdesk down -v` and remove
   `/opt/momentumdesk` and the two Caddy blocks (validate + reload).

## Decisions still needed from Voclain

- [ ] VPS renewal paid (the co-host box itself)
- [ ] DNS records set in Vercel (table above) + Resend domain verified
- [ ] GHCR package public, or read-only PAT for the server
- [ ] Support email + hours (legal placeholders `[SUPPORT CONTACT AND
      HOURS]`, `[PRIVACY CONTACT EMAIL]`, `[LEGAL ENTITY NAME]`,
      `[REGISTERED ADDRESS]`, `[COUNTRY]`, liability section — lawyer
      review or signed pilot agreement; banner stays until then)
- [ ] AI on or off at pilot launch (off is fine; app works without it)
- [ ] Repo stays public or goes private before pilot
- [ ] First pilot cohort + free-pilot terms
