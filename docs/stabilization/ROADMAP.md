# Orpheo Production Readiness Roadmap

> Tracked execution plan. Each phase is a separate GitHub issue and must be delivered in its own pull request.

## Current baseline

- Architecture/refactoring phases 1–4 have been delivered on main.
- Design-system/theme work is tracked separately in [PR #28](https://github.com/Wahabshk07/orpheo/pull/28). Finish and verify that PR before beginning the remaining implementation phases.
- Existing CI runs workspace lint, frontend architecture limits, API tests, typecheck, web/API builds, production Docker builds and Playwright browser E2E.
- The stabilization bug register remains the source of known risks; findings must not be marked fixed until regression tests and verification pass.

## Execution rules

1. Work in the order below. Do not start a dependent phase until its predecessor is merged and its CI is green.
2. One phase = one issue = one implementation PR. Link the issue from the PR and close it only after acceptance criteria and CI gates pass.
3. Keep each PR narrowly scoped. Do not combine unrelated phases or make broad rewrites without evidence.
4. Add a regression test for every confirmed defect. Prefer database-backed integration/concurrency tests for data invariants and real multi-user E2E for browser-visible realtime behavior.
5. Required PR checks: lint, frontend architecture quality, API unit/integration tests, typecheck, web/API builds, Docker image builds and Playwright E2E. Add focused security, concurrency, provider or load tests required by the phase.
6. A green CI run is necessary but not sufficient: include manual verification evidence for production-like behavior and record remaining limitations.
7. Do not merge or deploy automatically. Require human review and approval. Never run aggressive load tests against production without explicit approval.
8. Keep docs/stabilization/BUG_REGISTER.md and this roadmap current as findings are reproduced, fixed and verified.

## Delivery sequence

| Order | Phase | Tracking issue | Pull request requirement | Exit gate |
|---:|---|---|---|---|
| 0 | Design system, theme and responsive UI | [PR #28](https://github.com/Wahabshk07/orpheo/pull/28) | Existing dedicated PR | Semantic tokens, theme, responsive/accessibility checks and full CI green |
| 1 | Authentication, sessions and socket authorization | [#29](https://github.com/Wahabshk07/orpheo/issues/29) | One dedicated PR linked to #29 | Revocation, disabled-account, password-reset and negative HTTP/socket tests pass |
| 2 | Room membership, invitations and capacity invariants | [#30](https://github.com/Wahabshk07/orpheo/issues/30) | One dedicated PR linked to #30 | Membership counters, capacity, invitation races and host lifecycle tests pass |
| 3 | Playback engine and queue concurrency | [#31](https://github.com/Wahabshk07/orpheo/issues/31) | One dedicated PR linked to #31 | Concurrent playback and queue mutations remain deterministic and clients converge |
| 4 | Realtime chat, presence and reconnect recovery | [#32](https://github.com/Wahabshk07/orpheo/issues/32) | One dedicated PR linked to #32 | Stable pagination, reconnect recovery, presence and multi-user socket tests pass |
| 5 | Music providers, uploads and storage | [#33](https://github.com/Wahabshk07/orpheo/issues/33) | One dedicated PR linked to #33 | Provider failure isolation and upload validation/access/cleanup tests pass |
| 6 | Performance and realtime scalability | [#34](https://github.com/Wahabshk07/orpheo/issues/34) | One dedicated PR linked to #34 | Repeatable load evidence, documented SLOs and verified multi-instance adapter if scaling. **Local progress:** Redis Socket.IO adapter + cross-instance Jest test + HTTP k6 smoke + Socket chat smoke landed; staging dual-instance/sticky-session proof and repeated baselines still open. |
| 7 | Production readiness and release verification | [#35](https://github.com/Wahabshk07/orpheo/issues/35) | One dedicated PR linked to #35 | Backup restore, rollback, monitoring, production-like E2E/load and security gates complete |

## Pull request checklist

Copy this into every phase PR:

- [ ] Links exactly one roadmap issue and stays within that phase's scope.
- [ ] Reproduces the relevant defect/risk or records baseline evidence.
- [ ] Adds regression tests for changed behavior and negative authorization paths where relevant.
- [ ] Reviews database migration safety, indexes and rollback implications where applicable.
- [ ] Updates API contracts, environment examples and documentation when behavior changes.
- [ ] Runs focused tests and records exact commands/results.
- [ ] Passes all required CI checks, including Docker builds and Playwright E2E.
- [ ] Records manual or production-like verification evidence.
- [ ] Updates the bug register and roadmap status; no unresolved P0/P1 issue is hidden.
- [ ] Receives human review; merge/deploy remains an explicit approval step.

## Status tracking

Use the issue state as the canonical phase status:
- Open: not complete or currently being implemented.
- Closed: acceptance criteria met, PR merged, and required CI/manual verification recorded.

Do not mark a phase complete merely because implementation code exists or an earlier commit passed CI.