# e2e

> Folder guide · Path: `apps/web/e2e/`

## Purpose

Playwright end-to-end tests for visible authentication and room workflows.

## Files

- `auth.spec.ts` — Authentication workflows.
- `realtime-recovery.spec.ts` — API process-restart persistence and concurrent socket reconnect-storm tests.
- `rooms.spec.ts` — Room and multi-user workflows.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
