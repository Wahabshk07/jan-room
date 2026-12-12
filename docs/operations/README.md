# operations

> Folder guide · Path: `docs/operations/`

## Purpose

Operational runbooks with prerequisites, safe execution, expected signals and cleanup.

## Files

- `load-testing.md` — HTTP k6 and Socket.IO smoke guidance.
- `capacity-baseline.md` — filed SLO results and tested single-replica topology for #34.
- `backups-and-restore.md` — Compose PostgreSQL dump/restore drill and retention.
- `incident-runbooks.md` — API, database, Redis, provider and rollback procedures.
- `security-baseline.md` — current auth/header/rate-limit posture and open #44 gaps.
- `frontend-quality.md` — Playwright desktop/mobile gates, axe checks, and manual a11y checklist for #45.
- `observability-baseline.md` — correlation, health probes, backup drill evidence, and RPO/RTO targets for #46.
- `alerting.md` — readiness/latency/error alert matrix and webhook/uptime wiring for #46.
- `release-checklist.md` — Phase 10 (#35) go/no-go checklist, phase evidence, and human deploy approval.
- `rollback-rehearsal.md` — image/redeploy rollback path without destructive down-migrations.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
