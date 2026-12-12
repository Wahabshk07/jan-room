# Rollback rehearsal (#35)

Goal: return to a known-good API/web revision without data loss or down-migrations.

## Compose / Docker API host

1. Note the current image digest/tag and git SHA before changing anything.
2. Keep Postgres/Redis volumes mounted; do **not** delete `postgres_data`, `redis_data`, or `music_data`.
3. Redeploy the previous known-good API image:

```bash
# Example: pin the prior SHA-built image, then recreate only the API service.
docker compose -f docker-compose.prod.yml up -d --no-deps api
```

4. If the web app is on Vercel, promote/redeploy the previous deployment from the Vercel dashboard (Instant Rollback) rather than forcing a destructive git rewrite.
5. Smoke:

```bash
API_URL=https://api.your-domain.com WEB_URL=https://your-frontend ./scripts/release-smoke.sh
```

6. Confirm Socket.IO over WSS with two browsers (join room, chat, playback command).
7. Record timeline, impact, and follow-ups in the incident notes ([incident-runbooks.md](./incident-runbooks.md)).

## Database migrations

- Prefer forward-only, backward-compatible migrations.
- Do not run destructive down-migrations during an incident unless release notes require it **and** a verified backup exists (`./scripts/db-backup.sh` or provider PITR).
- If a bad migration shipped, restore into an isolated DB first (`./scripts/db-restore-drill.sh`) before touching primary.

## Local rehearsal evidence (2026-12-12)

- Backup + isolated restore drill succeeded (16 public tables, ~1s RTO) — see `observability-baseline.md`.
- Rollback procedure above is the approved production path; image pin/redeploy does not require schema downgrade for the current migration set on `main`.
