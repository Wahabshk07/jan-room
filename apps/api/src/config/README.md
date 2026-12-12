# config

> Folder guide · Path: `apps/api/src/config/`

## Purpose

Runtime environment validation and trusted-origin policy.

## Files

- `allowed-origins.ts` — trusted browser origins for CORS/Socket.IO.
- `env.validation.spec.ts` — deployment topology and required-secret tests.
- `env.validation.ts` — Zod validation for API runtime env, including `API_REPLICAS` and `SOCKET_IO_ADAPTER`.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
