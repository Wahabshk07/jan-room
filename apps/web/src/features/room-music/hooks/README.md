# hooks

> Folder guide · Path: `apps/web/src/features/room-music/hooks/`

## Purpose

Feature-level state and orchestration hooks.

## Files

- `use-room-music-page.ts` — Search debounce/cache, authenticated music requests, queue actions, upload flow and room chat/playback action adapters.

## Boundaries

- Use `use-room-music-socket.ts` for the underlying Socket.IO connection and authoritative realtime state.
- Keep presentational markup in the sibling `components/` folder.
- Keep shared feature contracts in the parent `types.ts`.

## Safe change workflow

1. Keep effects and callbacks dependency-safe.
2. Guard async state updates against stale/unmounted requests.
3. Preserve API authorization and socket version checks.
4. Keep every source file at or below 300 physical lines.
5. Add focused tests when state transitions or request behavior changes.
