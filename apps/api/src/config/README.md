# config

> Folder guide · Path: `apps/api/src/config/`

## Purpose

Runtime environment validation and trusted-origin policy.

## Files

- `allowed-origins.ts` — Implementation/configuration; read with its owning feature.
- `env.validation.spec.ts` — Automated tests.
- `env.validation.ts` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
