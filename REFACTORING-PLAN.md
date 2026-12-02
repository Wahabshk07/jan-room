# Refactoring roadmap

This roadmap is based on the current `main` branch after PRs #21–#23.

## Goals

- Preserve current product behavior while improving module boundaries.
- Keep every frontend source file at or below 300 physical lines.
- Make the line limit meaningful by keeping source consistently formatted.
- Separate rendering, state orchestration, network access, and realtime playback concerns.
- Add focused tests around extracted behavior before changing implementation details.
- Avoid abstractions that only move code without reducing coupling.

## Audit findings

1. The 300-line ESLint rule is active in `apps/web/eslint.config.mjs`, but several pages are compressed into unusually long physical lines. Physical line count alone therefore does not currently measure module complexity well.
2. `useRoomMusicSocket` currently coordinates Socket.IO lifecycle, room presence, chat delivery, playback commands, audio asset loading, and audio drift correction.
3. `useRoomMusicSocket` and `YouTubeRoomPlayer` independently calculate server-clock offsets and expected playback positions. This duplicates domain logic and can cause player synchronization to diverge.
4. `useRoomMusicPage` combines music search caching/debouncing, API access, upload/queue mutations, and page state. These are separable concerns, but should be extracted incrementally with behavior tests.
5. The room discovery and room details pages combine data loading, mutations, state, and large JSX views. They are candidates for feature hooks and presentational components.

## Implementation phases

### Phase 1 — Shared domain logic (in progress)

- Centralize server-clock offset and expected playback-position calculations.
- Use the same calculation for native audio and the YouTube player.
- Keep the existing socket protocol, API requests, UI, and playback commands unchanged.

### Phase 2 — Realtime separation

- Separate socket connection/auth renewal and event subscription from media playback.
- Give audio asset lifecycle and drift correction a focused hook.
- Keep queue, chat, and presence state independently testable.
- Add tests for reconnect, stale playback versions, duplicate messages, track changes, and cleanup.

### Phase 3 — Music feature separation

- Extract the music API client and search cache from `useRoomMusicPage`.
- Separate search/debounce state from queue/upload mutations.
- Keep page orchestration small and make mutation outcomes explicit.
- Test cache expiry, in-flight request deduplication, upload failures, and queue updates.

### Phase 4 — Room pages and UI composition

- Extract room discovery query state and join mutations into a feature hook.
- Split room cards, empty/loading/error states, and pagination into focused components.
- Split room details into overview, edit form, member list, invitation management, and confirmation dialog.
- Keep route files as thin composition boundaries.

### Phase 5 — Quality guardrails

- Format existing frontend files so the physical 300-line rule cannot be bypassed by compressed one-line source.
- Add targeted function-complexity and function-length checks only after auditing current violations.
- Keep lint, typecheck, API tests, production builds, and Playwright E2E as required validation.
- Review bundle/client boundaries and remove unnecessary client components only where behavior permits.

## Working rules

- One coherent refactoring slice per PR.
- Do not change API contracts or Socket.IO event names as part of structural refactoring.
- Do not suppress lint rules to make a refactor pass.
- Do not split files into arbitrary fragments just to meet line limits.
- Every extracted module must have a clear responsibility and a stable public interface.
- Merge only after CI and relevant regression tests pass.
