# dto

> Folder guide · Path: `apps/api/src/music/dto/`

## Purpose

Validated transport contracts for music search, queue additions and playback commands.

## Files

- `add-queue-item.dto.ts` — Implementation/configuration; read with its owning feature.
- `music-search.dto.ts` — Implementation/configuration; read with its owning feature.
- `playback-command.dto.spec.ts` — Automated tests.
- `playback-command.dto.ts` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
