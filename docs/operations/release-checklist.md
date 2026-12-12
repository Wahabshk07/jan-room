# Production release checklist (#35)

**Status:** release-*ready* after this checklist is green.  
**Deploy gate:** production traffic cutover still requires **explicit human approval** (do not auto-deploy).

## Preceding phases

| Phase | Issue | Evidence |
| --- | --- | --- |
| Auth / sessions / sockets | #29 | Closed |
| Rooms / invites / capacity | #30 | Closed |
| Playback / queue concurrency | #31 | Closed |
| Chat / presence / reconnect | #32 | Closed |
| Providers / uploads / media | #33 | Closed |
| Performance / scalability | #34 | Closed · `capacity-baseline.md` |
| Observability / backups / DR | #46 | Closed · `observability-baseline.md`, `alerting.md` |
| Security hardening | #44 | Closed · `security-baseline.md` |
| Frontend quality / a11y | #45 | Closed · `frontend-quality.md` |

Stabilization P1 items JR-001–JR-008 are marked fixed-and-verified in `docs/stabilization/BUG_REGISTER.md` against those phases. JR-009 (Redis fail-closed) remains an accepted P2 policy.

## Configuration (no secrets in git)

Verify in the target environment only:

- [ ] `WEB_URL` / `CORS_ORIGINS` match exact frontend origins (scheme + host)
- [ ] `NEXT_PUBLIC_API_URL` points at the public API origin (no trailing slash)
- [ ] JWT secrets ≥ 32 chars, unique access vs refresh
- [ ] Postgres + Redis on private networks; API behind HTTPS/WSS proxy
- [ ] `API_REPLICAS=1` until sticky sessions are proven
- [ ] Provider keys present only where features are enabled
- [ ] `METRICS_TOKEN` set if `/api/v1/metrics` is reachable outside the private network
- [ ] Managed Postgres automated backups **or** Compose cron: `db-backup.sh` + `db-backup-retain.sh`

Topology reference: root `DEPLOYMENT.md`.

## Recovery drills

| Drill | Command / doc | Local evidence (2026-12-12) |
| --- | --- | --- |
| Backup | `./scripts/db-backup.sh` | `.data/backups/orpheo-20261212T140003Z.sql.gz` |
| Isolated restore | `./scripts/db-restore-drill.sh` | 16 tables, ~1s RTO, primary untouched |
| Retention | `./scripts/db-backup-retain.sh` | keep=7 |
| Readiness alert path | `./scripts/health-alert.sh` | exits 0 when ready |
| Rollback | [rollback-rehearsal.md](./rollback-rehearsal.md) | Redeploy previous image tag; no down-migration by default |

## Smoke and CI gates

```bash
API_URL=http://127.0.0.1:4000 WEB_URL=http://127.0.0.1:3000 ./scripts/release-smoke.sh
pnpm --filter @orpheo/web test:e2e   # or rely on green CI
```

Required before approval:

- [ ] `release-smoke.sh` passes against the candidate environment
- [ ] Latest `main` CI green (lint, tests, typecheck, build, Playwright desktop + mobile)
- [ ] Security matrix / capacity / frontend quality docs reviewed for open exceptions
- [ ] Incident runbooks reachable: API, DB, Redis, provider, rollback

## Explicit release approval

Production deployment is **not** implied by closing #35.

Approver: __________________  
Date (UTC): __________________  
Candidate SHA: __________________  
Environment (staging / prod): __________________  
Go / No-go: __________________
