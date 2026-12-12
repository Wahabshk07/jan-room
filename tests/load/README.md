# load

> Folder guide · Path: `tests/load/`

## Purpose

k6 load scenarios for room traffic. Do not target production without approval.

## Files

- `rooms.k6.js` — HTTP room-discovery (and optional chat-history) k6 profiles.
- Socket.IO join/chat smoke: `apps/api/scripts/realtime-load.mjs`.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
