# src

> Folder guide · Path: `apps/api/src/`

## Purpose

Backend source root. main.ts bootstraps Nest; app.module.ts composes feature modules.

## Files

- `app.module.ts` — Implementation/configuration; read with its owning feature.
- `main.ts` — Implementation/configuration; read with its owning feature.

## Child folders

- [`auth/`](auth/README.md)
- [`config/`](config/README.md)
- [`database/`](database/README.md)
- [`health/`](health/README.md)
- [`music/`](music/README.md)
- [`realtime/`](realtime/README.md)
- [`rooms/`](rooms/README.md)
- [`security/`](security/README.md)
- [`social/`](social/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
