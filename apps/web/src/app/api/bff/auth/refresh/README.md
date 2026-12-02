# refresh

> Folder guide · Path: `apps/web/src/app/api/bff/auth/refresh/`

## Purpose

BFF refresh route; rotates session using HttpOnly cookie and returns short-lived access data.

## Files

- `route.ts` — Next.js route handler.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
