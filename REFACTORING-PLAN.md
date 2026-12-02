# Refactoring roadmap

This roadmap tracks the incremental architecture work for Jan Room. The first two slices are implemented across PRs #24 and #25.

## Goals

- Preserve current product behavior while improving module boundaries.
- Keep every frontend source file at or below 300 physical lines.
- Separate rendering, state orchestration, network access, and realtime playback concerns.
- Add focused regression coverage before changing behavior.
- Avoid abstractions that only move code without reducing coupling.

## Completed slices

### Slice 1 — Shared domain logic and API boundaries (PR #24)

- Centralized server-clock offset and expected playback-position calculations.
- Native audio and YouTube now use the same playback clock calculation.
- Extracted room-music API requests, search cache, and in-flight request deduplication into a service.
- Preserved API and Socket.IO contracts.

### Slice 2 — Realtime media and music feature boundaries (PR #25)

- Extracted native audio loading, object URL lifecycle, ended-track handling, and drift correction into `useRoomAudioPlayback`.
- Kept socket connection, room membership, chat, presence, and playback event orchestration in `useRoomMusicSocket`.
- Moved shared realtime payload types into `room-music.types.ts`.
- Extracted music library search/debounce/upload behavior into `useMusicLibrary`.
- Extracted queue add/remove/vote mutations into `useRoomQueue`.
- Kept `useRoomMusicPage` as the feature composition hook.

## Remaining slices

### Slice 3 — Room page composition

- Extract room discovery query and join state into a focused hook.
- Split room cards, empty/loading/error states, and pagination into presentational components.
- Extract room-details data loading and mutations from the route.
- Split room details into overview, edit form, member list, invitation management, and delete confirmation components.
- Keep route files as thin composition boundaries.

### Slice 4 — Quality guardrails and formatting

- Format compressed frontend source so physical line limits measure real complexity rather than minified lines.
- Keep every frontend source file at or below 300 lines after formatting and extraction.
- Add function complexity/length checks after measuring and resolving current violations.
- Add focused unit coverage for playback clock, search cache, queue mutations, and realtime lifecycle where test infrastructure supports it.

### Slice 5 — Final architecture and performance review

- Review client/server component boundaries and remove unnecessary client components only where behavior permits.
- Check render churn, duplicate requests, cache lifecycle, and bundle impact.
- Review reconnect, stale playback version, track changes, and resource cleanup.
- Verify lint, typecheck, API tests, production builds, Docker builds, and Playwright E2E.

## Working rules

- One coherent refactoring slice per PR.
- Do not change API contracts or Socket.IO event names as part of structural refactoring.
- Do not suppress lint rules to make a refactor pass.
- Do not split files into arbitrary fragments just to meet line limits.
- Every extracted module must have a clear responsibility and stable public interface.
- Merge only after CI and relevant regression tests pass.
