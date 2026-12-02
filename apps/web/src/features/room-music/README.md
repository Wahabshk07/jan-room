# room-music

> Folder guide · Path: `apps/web/src/features/room-music/`

## Purpose

Owns the room music page's feature-specific orchestration, view components and shared frontend types.

## Files

- [`types.ts`](types.ts) — Track, queue item and upload input types.

## Child folders

- [`components/`](components/README.md) — Library, queue, chat and upload views.
- [`hooks/`](hooks/README.md) — Room music state, API operations and realtime integration.

## Data flow

The route composes the feature components. The feature hook owns page state and API actions. The realtime socket hook remains the source of live playback, queue, chat and presence updates.

## Safe change workflow

1. Keep presentational components focused on rendering and user input.
2. Keep API and state orchestration in hooks.
3. Preserve server authorization and the existing room playback protocol.
4. Keep each source file at or below 300 physical lines.
5. Add tests for behavior changes and update this guide when ownership changes.
