# rooms

> Folder guide · Path: `apps/api/src/rooms/`

## Purpose

Room creation/listing, membership, ownership transfer, member removal, invitations and access rules. Membership mutations use serializable transactions with bounded retries.

## Files

- `rooms.controller.ts` — Implementation/configuration; read with its owning feature.
- `rooms.e2e.spec.ts` — Automated tests.
- `rooms.module.ts` — Implementation/configuration; read with its owning feature.
- `rooms.service.spec.ts` — Automated tests.
- `rooms.service.ts` — Implementation/configuration; read with its owning feature.

## Child folders

- [`dto/`](dto/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
