# dto

> Folder guide · Path: `apps/api/src/rooms/dto/`

## Purpose

Validated request DTOs for room creation, updates, listing and invite operations.

## Files

- `accept-invite.dto.ts` — Implementation/configuration; read with its owning feature.
- `create-invite.dto.ts` — Implementation/configuration; read with its owning feature.
- `create-room.dto.ts` — Implementation/configuration; read with its owning feature.
- `list-rooms.dto.ts` — Implementation/configuration; read with its owning feature.
- `update-room.dto.ts` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
