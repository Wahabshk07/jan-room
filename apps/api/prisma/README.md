# prisma

> Folder guide · Path: `apps/api/prisma/`

## Purpose

Prisma schema, append-only migrations and seed scripts. Review SQL; never rewrite applied migrations.

## Files

- `schema.prisma` — Prisma data model.
- `seed-music.cjs` — Implementation/configuration; read with its owning feature.

## Child folders

- [`migrations/`](migrations/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
