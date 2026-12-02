# Refactoring roadmap

This roadmap tracks the incremental architecture work for Jan Room. Slices 1–3 are implemented in PRs #24, #25, and #26.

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

- Extracted native audio loading, object URL lifecycle, ended-track handling, and drift correction into useRoomAudioPlayback.
- Kept socket connection, room membership, chat, presence, and playback event orchestration in useRoomMusicSocket.
- Moved shared realtime payload types into room-music.types.ts.
- Extracted music library search/debounce/upload behavior into useMusicLibrary.
- Extracted queue add/remove/vote mutations into useRoomQueue.
- Kept useRoomMusicPage as the feature composition hook.

### Slice 3 — Room page composition (PR #26)

- Extracted room discovery search, pagination, request cancellation, and join behavior into useRoomDiscovery.
- Split discovery cards, controls, loading/empty states, and pagination into focused components.
- Extracted room details loading, membership state, and room/invitation mutations into useRoomDetails.
- Split room overview, edit form, member list, invitation management, and delete confirmation into focused components.
- Kept route files as composition boundaries.
- Parallelized independent member and invitation reads after membership is resolved.

## Remaining slices

### Slice 4 — Quality guardrails and formatting

- Format remaining compressed frontend source so physical line limits measure real complexity rather than minified lines.
- Keep every frontend source file at or below 300 lines after formatting and extraction.
- Add function complexity/length checks after measuring and resolving current violations.
- Add focused unit coverage for playback clock, search cache, queue mutations, room discovery request lifecycle, room details mutations, and realtime lifecycle where test infrastructure supports it.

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
