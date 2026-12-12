# Incident runbooks

Severity: **SEV-1** user-facing outage or data loss risk · **SEV-2** degraded realtime/auth · **SEV-3** partial provider or non-critical UI.

Alert routing and thresholds: [alerting.md](./alerting.md). Baseline evidence and RPO/RTO: [observability-baseline.md](./observability-baseline.md).

Never paste tokens, passwords, cookies, uploaded media, or personal data into tickets or chat.

## API outage

1. Check `GET /api/v1/health` (process) and `GET /api/v1/health/ready` (Postgres + Redis).
2. Inspect API logs for correlated `x-request-id` JSON lines and recent deploys.
3. If readiness fails on Postgres/Redis, restore those dependencies before restarting the API.
4. Roll back the last deploy if a bad release coincides with the outage.
5. Confirm room list, login and Socket.IO connect after recovery.

## Database restore

1. Prefer provider PITR when available.
2. For Compose self-host: take a fresh dump if the primary is still readable (`./scripts/db-backup.sh`).
3. Restore into an isolated database first (`./scripts/db-restore-drill.sh`) and verify table counts/app smoke.
4. Only then promote/replace the primary with an approved maintenance window.
5. Record RPO/RTO in the incident notes.

## Redis outage

1. Expect rate limiting to fail closed (HTTP 503) and Socket.IO Redis adapter degradation.
2. Keep API replicas at 1 if Pub/Sub is unavailable; do not scale horizontally without Redis.
3. Restore Redis from managed service or restart the Compose Redis container with AOF volume intact.
4. Verify readiness, login rate limits and a two-client chat smoke after recovery.

## Music provider outage

1. Confirm local/royalty-free and upload playback still work.
2. Disable or hide the failing provider in config if it returns hard errors that break search UX.
3. Monitor `/api/v1/metrics` provider-adjacent error rates; do not log provider tokens.

## Rollback

1. Redeploy the previous known-good API/web release.
2. Do not run destructive down-migrations unless the release notes require them and a backup exists.
3. Smoke: health/ready, login/refresh, create/join room, chat, playback command.
4. Leave a short incident summary with timeline, impact and follow-ups.
