# Refactoring roadmap

This roadmap tracks the incremental architecture work for Jan Room. Slices 1–4 are implemented in PRs #24–#27.

## Goals

- Preserve product behavior while improving module boundaries.
- Keep every frontend source file at or below 300 physical lines.
- Separate rendering, state orchestration, network access, and realtime playback concerns.
- Add focused regression coverage before changing behavior.
- Avoid abstractions that only move code without reducing coupling.

## Completed slices

### Slice 1 — Shared domain logic and API boundaries (PR #24)

- Centralized server-clock offset and expected playback-position calculations.
- Native audio and YouTube player use the same playback clock calculation.
- Extracted room-music API requests, search cache, and in-flight request deduplication.
- Preserved API and Socket.IO contracts.

### Slice 2 — Realtime media and music feature boundaries (PR #25)

- Extracted native audio loading, object URL lifecycle, ended-track handling, and drift correction.
- Kept socket connection, room membership, chat, presence, and playback event orchestration in useRoomMusicSocket.
- Moved shared realtime payload types into room-music.types.ts.
- Extracted music library search/debounce/upload behavior into useMusicLibrary.
- Extracted queue add/remove/vote mutations into useRoomQueue.
- Kept useRoomMusicPage as the feature composition hook.

### Slice 3 — Room page composition (PR #26)

- Extracted room discovery request lifecycle, debounced search, pagination, cancellation, and join behavior.
- Split discovery cards, controls, loading/empty states, and pagination into focused components.
- Extracted room detail loading, membership state, room updates, invitations, join/leave, and deletion.
- Split overview, edit form, member list, invitation management, and delete confirmation.
- Kept route files as composition boundaries.

### Slice 4 — Quality guardrails and regression coverage (PR #27)

- Fixed the React effect lint violation in room detail loading and removed an unused import.
- Added a frontend architecture check for function length and cyclomatic complexity in feature and hook modules.
- Added focused playback-clock unit tests for clock offset, playing progression, paused/stopped states, and non-negative positions.
- Added a host room-edit/delete browser regression test.
- Formatted the room creation, invite acceptance, auth form, site header, and home page source so physical line counts and reviews remain meaningful.
- Added an explicit formatting check for the touched frontend files.

## Remaining slice

### Slice 5 — Final architecture and performance review

- Review client/server component boundaries and remove unnecessary client components only where behavior permits.
- Check render churn, duplicate requests, cache lifecycle, and bundle impact.
- Review reconnect, stale playback version, track changes, and resource cleanup.
- Verify lint, architecture checks, formatting, typecheck, API tests, production builds, Docker builds, and Playwright E2E.

## Working rules

- One coherent refactoring slice per PR.
- Do not change API contracts or Socket.IO event names as part of structural refactoring.
- Do not suppress lint rules to make a refactor pass.
- Do not split files into arbitrary fragments just to meet line limits.
- Every extracted module must have a clear responsibility and stable public interface.
- Merge only after CI and relevant regression tests pass.
