# Observability and DR baseline (#46)

Filed from local Compose verification on 2026-12-12.

## Correlation and privacy

- HTTP access logs emit JSON with `requestId`, method, route template, status, and duration (`x-request-id` echoed on responses).
- Socket connect/disconnect logs emit JSON with `socketId` and outcome only — no tokens, emails, room payloads, or chat content.
- Prometheus metrics at `/api/v1/metrics` use route templates and aggregate counters only (`METRICS_TOKEN` required in production).

## Health probes

| Probe | Path | Behavior |
| --- | --- | --- |
| Liveness | `GET /api/v1/health` | Process up; no dependency queries |
| Readiness | `GET /api/v1/health/ready` | Postgres `SELECT 1` + Redis `PING`; HTTP 503 when either fails |

Covered by `apps/api/src/health` unit tests. Orchestrators should restart only on liveness failure; remove from load balancers on readiness failure.

## Backup / restore drill evidence

| Field | Value |
| --- | --- |
| Backup command | `./scripts/db-backup.sh` |
| Backup artifact | `.data/backups/orpheo-20261212T134817Z.sql.gz` (~18 KB logical dump) |
| Restore command | `./scripts/db-restore-drill.sh` |
| Restore target | isolated DB `orpheo_restore_drill` |
| Public tables restored | 16 |
| Measured RTO | ~1 second (drill wall clock) |
| Primary DB | untouched (`orpheo`) |
| Retention helper | `./scripts/db-backup-retain.sh` (`BACKUP_KEEP` default 7) |

## Formal RPO / RTO targets (Compose / single-host)

| Objective | Target | How we meet it |
| --- | --- | --- |
| RPO | ≤ 24 hours | Daily `db-backup.sh` (+ provider PITR when managed Postgres is used) |
| RTO | ≤ 1 hour | Documented restore drill; local drill measured ~1s for schema+data reload into an empty DB |

Production managed Postgres should prefer provider point-in-time recovery; keep the Compose scripts for self-hosted topologies and CI-like drills.

## Alert routing

See [alerting.md](./alerting.md). Critical failures must produce actionable pages before traffic grows; synthetic readiness checks are the minimum bar.

## Remaining human/platform steps (do not block code close)

These require production credentials and cannot be completed from the repo alone:

1. Enable the hosting provider’s automated Postgres backups + failure notifications.
2. Attach `ALERT_WEBHOOK_URL` or an uptime monitor to the live API origins.
3. Confirm Vercel/Railway health notifications reach the same on-call channel.
4. Re-run the restore drill against a staging copy of production data before each release candidate (#35).
