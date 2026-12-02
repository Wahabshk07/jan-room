# lib

> Folder guide · Path: `apps/web/src/lib/`

## Purpose

Auth session and API helpers. Keep browser/server boundaries explicit.

## Files

- `auth-session.ts` — Implementation/configuration; read with its owning feature.
- `bff-auth.ts` — Implementation/configuration; read with its owning feature.
- `rooms-api.ts` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
