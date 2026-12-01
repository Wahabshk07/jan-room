# Jam Room Stabilization Plan

## Objective
Stabilize the existing application with the smallest safe changes, preserving working behavior. Work phase-by-phase on this branch; do not merge until all release gates pass.

## Working rules
- Reproduce and record a defect before changing behavior.
- Treat authorization as server-side state; socket room membership is routing state only.
- Keep database mutations atomic where multiple records or invariants are involved.
- Add a regression test for every confirmed defect.
- Do not weaken validation, security, CI, or tests to obtain a green build.
- Avoid new dependencies and broad rewrites unless evidence requires them.
- Run focused tests after each change, then full lint, test, typecheck, build and E2E suites.
- Record commands, environment, results and known limitations. Never claim tests passed unless they were run.

## Phases and exit gates

### Phase 0 — Baseline and evidence
- [ ] Record current main SHA, branch, PRs, CI state and migration state.
- [ ] Map API routes, socket events, frontend workflows and data ownership.
- [ ] Run install, lint, API tests, typecheck, build and browser E2E in CI.
- [ ] Reproduce each suspected issue and classify P0-P3.
- [ ] Create workflow and regression-test matrices.
Exit: baseline results and a verified issue register exist.

### Phase 1 — Authentication and security
- [ ] Review access-token claims, refresh rotation, logout, disabled accounts and session revocation.
- [ ] Ensure socket identity and session validity are checked for the lifetime of protected operations.
- [ ] Revalidate membership/role before sensitive socket actions and broadcasts.
- [ ] Review CORS, DTO validation, upload limits, rate limits, secrets and error disclosure.
- [ ] Add negative authorization tests for HTTP and existing socket connections.
Exit: revoked/disabled users and unauthorized members cannot perform protected actions.

### Phase 2 — Room and membership integrity
- [ ] Verify room creation, public/private discovery, invite acceptance/revocation and capacity boundaries.
- [ ] Audit all membership writes for atomic memberCount maintenance.
- [ ] Define host departure, ownership transfer, room deletion and member removal behavior.
- [ ] Ensure membership revocation prevents further socket actions and room data delivery.
- [ ] Add concurrent join/invite and idempotency tests.
Exit: room, membership, invitation and capacity invariants survive concurrency.

### Phase 3 — Playback engine
Status: implementation in progress; automated CI and runtime verification are still required.
- [ ] Make state transitions atomic and serialize or compare-and-swap concurrent commands. (Serializable transaction + expectedVersion guard implemented; concurrency test pending.)
- [x] Define host-only playback command permissions.
- [x] Prevent duplicate NEXT/track-ended progression with expectedVersion checks on native audio and YouTube completion.
- [ ] Verify seek, pause/resume, late join, reconnect, stale async fetch and restart recovery.
- [ ] Test version monotonicity and convergence across clients, including concurrent database-backed commands.
Exit: one authoritative state and deterministic transitions under concurrency.

### Phase 4 — Queue and voting
- [ ] Define deterministic ordering, current-track behavior and tie-breaking.
- [ ] Make insert/remove/reorder/vote mutations transaction-safe.
- [ ] Prevent duplicate positions and temporary-position collisions.
- [ ] Ensure queue mutations and playback progression cannot race into invalid state.
- [ ] Test queue limits, simultaneous writes and vote idempotency.
Exit: no lost votes, duplicate positions or duplicate progression.

### Phase 5 — Realtime and chat
- [ ] Revalidate authorization on every protected event.
- [ ] Define multi-tab presence semantics and cross-instance adapter behavior.
- [ ] Use stable compound cursors for chat pagination.
- [ ] Recover persisted state after reconnect; deduplicate messages/events.
- [ ] Test out-of-order events, reconnect storms and API instance restarts.
Exit: reconnecting clients converge to persisted room state without unauthorized delivery.

### Phase 6 — Music providers and uploads
- [ ] Verify official provider playback mechanisms and provider-specific restrictions.
- [ ] Normalize timeouts, quota errors, credentials and unavailable-track behavior.
- [ ] Validate file signatures, size, metadata, storage cleanup and access control.
- [ ] Prevent provider outages from breaking local/royalty-free playback.
- [ ] Test provider success, timeout, quota and malformed responses.
Exit: provider failure is isolated and upload access is authorized.

### Phase 7 — Performance and scalability
- [ ] Measure query count/latency, connection pools, Redis usage and socket fan-out.
- [ ] Add/adjust indexes only from query evidence and migration review.
- [ ] Verify Redis Socket.IO adapter for multi-instance deployment.
- [ ] Bound payloads, pagination, retries, provider calls and expensive operations.
- [ ] Load test room joins, queue writes, chat, playback and reconnects.
Exit: documented latency/error/resource targets are met at agreed load.

### Phase 8 — Production verification
- [ ] Run full unit, integration, E2E, security and concurrency suites.
- [ ] Run load and failure/recovery tests.
- [ ] Verify migrations on a production-like database and rehearse rollback.
- [ ] Verify health checks, observability, secrets and deployment configuration.
- [ ] Review all P0/P1 findings and obtain human review before merge.
Exit: no open P0/P1 issue, CI green, rollback tested and release checklist signed off.

## Change log
- Initial baseline: main branch inspected for package scripts, CI workflow, Prisma schema, room service, music service, social service, auth service and music gateway.
- First hardening change: protected socket playback, chat and queue-refresh events now re-check persisted room membership rather than trusting the socket's cached joined-room set. Regression tests and runtime verification are still required.

- Phase 3 implementation branch: playback commands now require `expectedVersion`; stale commands are rejected and the latest persisted snapshot is returned to the initiating socket client. Native audio and YouTube track-ended events send versioned NEXT commands. DTO, service and gateway regression tests were added; CI/runtime verification is pending.
