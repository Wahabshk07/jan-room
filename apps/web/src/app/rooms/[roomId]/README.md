# [roomId]

> Folder guide · Path: `apps/web/src/app/rooms/[roomId]/`

## Purpose

Dynamic room page. API revalidates access; route ID is not proof of membership.

## Files

- `page.tsx` — Next.js page.

## Child folders

- [`music/`](music/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
