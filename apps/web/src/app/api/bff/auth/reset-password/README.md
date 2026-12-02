# reset-password

> Folder guide · Path: `apps/web/src/app/api/bff/auth/reset-password/`

## Purpose

BFF reset completion route; forwards one-time token/new password and clears refresh cookie on success.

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
