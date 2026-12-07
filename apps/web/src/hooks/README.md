# hooks

> Folder guide · Path: `apps/web/src/hooks/`

## Purpose

Reusable stateful React hooks. Own lifecycle cleanup and expose typed interfaces.

## Files

- `use-room-music-socket.ts` — Authenticated Socket.IO lifecycle, room snapshots and missed-chat recovery after reconnect.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
