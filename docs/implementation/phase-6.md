# Phase 6 — Performance and realtime scalability

## Current implementation

- Protected Prometheus metrics at `GET /api/v1/metrics` (Bearer `METRICS_TOKEN` in production).
- HTTP request counts and latency histograms use route templates, HTTP method and status code; raw paths, user IDs, room IDs, tokens and message contents are never metric labels.
- Socket.IO handlers count room joins, playback commands, chat sends and queue notifications without recording payloads.
- Process uptime, resident memory and heap usage are exported.
- Production requires a random `METRICS_TOKEN` (32+ characters); scrape with `Authorization: Bearer <token>`.
- HTTP k6 workflow is manually triggered (`tests/load/rooms.k6.js`) with smoke/baseline/stress profiles.
- Socket.IO Redis adapter is enabled at process boot (`apps/api/src/realtime/redis-io.adapter.ts`) so room broadcasts work across API replicas.
- Cross-instance broadcast coverage lives in `redis-io.adapter.spec.ts`.
- Authenticated Socket.IO smoke lives in `apps/api/scripts/realtime-load.mjs` (join + chat fan-out).

## Scrape

```bash
curl -H "Authorization: Bearer $METRICS_TOKEN" https://<api-host>/api/v1/metrics
```

Metrics are process-local. Scrape each replica separately and aggregate in Prometheus or a compatible backend. Keep the endpoint private to the monitoring network.

## Local verification

```bash
# HTTP smoke
BASE_URL=http://127.0.0.1:4000 PROFILE=smoke HOLD_DURATION=30s RAMP_DURATION=10s k6 run tests/load/rooms.k6.js

# Socket smoke (requires a real member access token + room id)
ACCESS_TOKEN=... ROOM_ID=... pnpm --filter @orpheo/api exec node ./scripts/realtime-load.mjs

# Cross-instance adapter test
pnpm --filter @orpheo/api test -- redis-io.adapter.spec.ts
```

## Pass criteria (local / staging)

| Workload | Target |
| --- | --- |
| HTTP room discovery | failure rate < 1%, p95 < 500 ms, p99 < 1 s |
| Socket join + chat fan-out | success for ≥2 clients on one room |
| Cross-instance broadcast | event emitted on instance A is received on instance B |

Record achieved RPS, latency, error rate, API CPU/memory, PostgreSQL connections and Redis latency with each baseline run. A sustainable capacity number is the highest hold stage that meets the SLO without rising errors; repeat three times and keep the lowest stable result.

## Scaling topology

1. One API replica is the default and remains the production recommendation until sticky sessions are proven.
2. Multi-replica requires `SOCKET_IO_ADAPTER=redis` (already the default) plus sticky sessions for polling or websocket-only clients.
3. Do not raise `API_REPLICAS` in Compose/production until the cross-instance test and a dual-instance manual chat/presence check both pass.

## Local evidence (2026-12-12)

- Cross-instance Redis adapter Jest test: pass
- HTTP k6 smoke (`PROFILE=smoke`): 0% failures, p95 ≈ 10 ms, p99 ≈ 33 ms
- Socket join + chat fan-out smoke: pass for 2 clients on a real room

## Remaining acceptance work

1. Correlate request latency with PostgreSQL pool/slow-query telemetry and Redis latency under baseline/stress.
2. Capture staging baselines three times and file the lowest stable capacity in operations notes.
3. Verify Redis interruption, recovery, graceful shutdown and reconnect snapshot convergence under dual instances.
4. Enable multiple replicas in a staging deploy only after sticky-session proof.

No production load test, replica increase, merge or deployment is authorized solely by this implementation.
