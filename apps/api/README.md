# api

> Folder guide · Path: `apps/api/`

## Purpose

NestJS backend exposing REST /api/v1 and Socket.IO. Composes features, validates config and uses Prisma/PostgreSQL.

## Files

- `.env.example` — Implementation/configuration; read with its owning feature.
- `Dockerfile` — Implementation/configuration; read with its owning feature.
- `eslint.config.mjs` — Implementation/configuration; read with its owning feature.
- `jest.config.ts` — Implementation/configuration; read with its owning feature.
- `nest-cli.json` — Implementation/configuration; read with its owning feature.
- `package.json` — Implementation/configuration; read with its owning feature.
- `tsconfig.build.json` — Implementation/configuration; read with its owning feature.
- `tsconfig.json` — Implementation/configuration; read with its owning feature.

## Child folders

- [`prisma/`](prisma/README.md)
- [`scripts/`](scripts/) — local load/smoke helpers (for example realtime Socket.IO fan-out)
- [`src/`](src/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)

## Observability

The API exposes Prometheus text metrics at `GET /metrics` (outside the `/api/v1` prefix). Production requires `METRICS_TOKEN`; scrape with `Authorization: Bearer <token>` and keep the endpoint private to the monitoring network. Metrics include HTTP request counts/latency by route template and status, Socket.IO event counts, process uptime and memory. They are process-local; scrape each API replica separately until a centralized metrics backend aggregates them. See [observability](src/observability/README.md).
