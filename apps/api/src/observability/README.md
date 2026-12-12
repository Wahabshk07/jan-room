# observability

> Folder guide · Path: `apps/api/src/observability/`

## Purpose

Low-overhead Prometheus text metrics for HTTP latency, status codes, Socket.IO event counts and process memory. Route labels use Nest route templates, never raw URLs or user-provided identifiers.

## Security

Production scraping requires a bearer token in `METRICS_TOKEN`. Use a random secret of at least 32 characters and keep the endpoint private to the monitoring network where possible. Metrics contain aggregate operational data only; never add tokens, message bodies, room IDs or user IDs as labels.

## Files

- `metrics.controller.ts` — protected scrape endpoint.
- `metrics.interceptor.ts` — HTTP request duration and status instrumentation.
- `metrics.module.ts` — global metrics provider and interceptor registration.
- `metrics.service.ts` — bounded in-process counters and histograms.
- `metrics.service.spec.ts` — metrics behavior tests.
- `request-context.middleware.ts` — `x-request-id` correlation and privacy-safe HTTP access logs.
- `request-context.middleware.spec.ts` — request-id acceptance tests.

Socket connect/disconnect correlation lives on `MusicGateway` (privacy-safe `socketId` JSON logs + `connect`/`disconnect` metrics). Operational baselines: `docs/operations/observability-baseline.md`, `docs/operations/alerting.md`.

## Limitations

Metrics are process-local. Scrape every replica separately and aggregate in the monitoring backend. They are not a substitute for distributed tracing or database/Redis-native telemetry.
