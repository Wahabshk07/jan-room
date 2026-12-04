# Phase 6 — Performance and realtime scalability

## Current implementation

- Protected Prometheus metrics at `GET /metrics` (outside the `/api/v1` prefix).
- HTTP request counts and latency histograms use route templates, HTTP method and status code; raw paths, user IDs, room IDs, tokens and message contents are never metric labels.
- Socket.IO handlers count room joins, playback commands, chat sends and queue notifications without recording payloads.
- Process uptime, resident memory and heap usage are exported.
- Production requires a random `METRICS_TOKEN` (32+ characters); scrape with `Authorization: Bearer <token>`.
- Existing k6 workflow is manually triggered and requires a target URL. Smoke, baseline and stress profiles are documented; remote targets must use HTTPS.
- Multiple API replicas remain explicitly blocked until a shared Socket.IO adapter and cross-instance tests are implemented.

## Scrape

```bash
curl -H "Authorization: Bearer $METRICS_TOKEN" https://<api-host>/metrics
```

Metrics are process-local. Scrape each replica separately and aggregate in Prometheus or a compatible backend. Keep the endpoint private to the monitoring network.

## Remaining acceptance work

1. Add the official Socket.IO Redis adapter and verify cross-instance broadcasts, acknowledgements, room membership and presence.
2. Add Socket.IO k6 workloads for authenticated joins, chat fan-out, playback and reconnect storms; HTTP k6 is not a substitute.
3. Correlate request latency with PostgreSQL pool/slow-query telemetry, Redis latency and CPU/memory.
4. Establish repeatable staging baselines and document p95/p99, error rates, resource use and sustainable capacity.
5. Verify Redis interruption, recovery, graceful shutdown and reconnect snapshot convergence.
6. Enable multiple replicas only after all cross-instance tests pass.

No production load test, replica increase, merge or deployment is authorized by this implementation.
