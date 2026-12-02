# dto

> Folder guide · Path: `apps/api/src/social/dto/`

## Purpose

Validated payloads for room messages and queue vote/move operations.

## Files

- `move-queue-item.dto.ts` — Implementation/configuration; read with its owning feature.
- `send-room-message.dto.ts` — Implementation/configuration; read with its owning feature.
- `vote-queue-item.dto.ts` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
