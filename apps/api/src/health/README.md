# health

> Folder guide · Path: `apps/api/src/health/`

## Purpose

Liveness/readiness endpoints and dependency checks. Keep probes fast and side-effect free.

## Files

- `health.controller.spec.ts` — Automated tests.
- `health.controller.ts` — Implementation/configuration; read with its owning feature.
- `health.module.ts` — Implementation/configuration; read with its owning feature.
- `health.service.ts` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
