# Jam Room load testing

## Scope
`tests/load/rooms.k6.js` measures public room discovery and optionally authenticated chat-history reads. It checks liveness before load and dependency readiness afterward. If a test token and room ID are supplied, it samples chat-history reads once per 120 iterations so the test does not mistake the per-user API rate limit for server capacity. It does not claim to measure Socket.IO concurrency, chat broadcast fan-out, synchronized playback, provider APIs, or media bandwidth.

## Local run
Install Grafana k6, start API, PostgreSQL and Redis:

```bash
BASE_URL=http://127.0.0.1:4000 TARGET_RPS=25 HOLD_DURATION=2m k6 run tests/load/rooms.k6.js
```

Authenticated room history:

```bash
BASE_URL=https://staging-api.example.com ACCESS_TOKEN='<short-lived-token>' ROOM_ID='<room-uuid>' TARGET_RPS=25 HOLD_DURATION=2m k6 run tests/load/rooms.k6.js
```

Never commit tokens. Run against staging or a dedicated load environment. Start at 5 RPS and increase gradually (10, 25, 50, 100). Do not run an aggressive load against production without explicit approval.

## Sustainable capacity criteria
Report achieved request rate, p50/p95/p99 latency, failure rate, dropped iterations, API CPU/memory, PostgreSQL CPU/connections/slow queries and Redis latency. Sustainable capacity is the highest full hold stage meeting the SLO without resource saturation or rising errors. Repeat three times and use the lowest stable result.

Initial SLO: failure rate below 1%, p95 below 500 ms and p99 below 1 s for public room discovery; no dropped iterations or database pool exhaustion.

A result is valid only for the tested deployment size, region, database tier, cache, network and traffic mix. Do not extrapolate it as a universal project RPS.
