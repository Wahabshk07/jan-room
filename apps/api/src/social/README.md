# social

> Folder guide · Path: `apps/api/src/social/`

## Purpose

Room chat with stable backward/forward compound cursors for history and reconnect catch-up, queue voting/reordering, social endpoints and Redis-backed rate limiting.

## Files

- `redis-rate-limiter.service.ts` — Implementation/configuration; read with its owning feature.
- `social.controller.ts` — Implementation/configuration; read with its owning feature.
- `social.module.ts` — Implementation/configuration; read with its owning feature.
- `social.service.spec.ts` — Automated tests.
- `social.service.ts` — Implementation/configuration; read with its owning feature.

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
