# Phase 6 — Performance and realtime scalability

Tracking: GitHub [#34](https://github.com/Wahabshk07/orpheo/issues/34).

## Current implementation

- Protected Prometheus metrics at `GET /api/v1/metrics` (Bearer `METRICS_TOKEN` in production).
- HTTP request counts and latency histograms use route templates; never raw paths or user/room IDs.
- Socket.IO Redis adapter at boot (`apps/api/src/realtime/redis-io.adapter.ts`); graceful close on SIGINT/SIGTERM.
- Cross-instance broadcast, presence `fetchSockets`, and Redis pause recovery in `redis-io.adapter.spec.ts`.
- HTTP k6 profiles: `tests/load/rooms.k6.js` (smoke/baseline/stress).
- Authenticated Socket.IO smoke: `apps/api/scripts/realtime-load.mjs` (join, chat fan-out, reconnect).
- Capacity and topology notes: `docs/operations/capacity-baseline.md`.
- `API_REPLICAS` defaults to 1; production Compose/Terraform keep a single replica until sticky sessions are proven.

## Local verification

```bash
BASE_URL=http://127.0.0.1:4000 PROFILE=smoke HOLD_DURATION=20s RAMP_DURATION=5s k6 run tests/load/rooms.k6.js
ACCESS_TOKEN=... ROOM_ID=... pnpm --filter @orpheo/api exec node ./scripts/realtime-load.mjs
pnpm --filter @orpheo/api exec jest --runInBand src/realtime/redis-io.adapter.spec.ts
```

## Acceptance status

| Criterion | Status |
| --- | --- |
| Documented p95/p99/error targets met at agreed workload | Met for local smoke topology; see capacity-baseline.md |
| Load tests cover HTTP and realtime | HTTP k6 + Socket smoke + CI adapter suite |
| Multi-instance event delivery and presence verified before raising replicas | Automated dual-node broadcast + presence; replicas stay at 1 |
| Bottlenecks and tested topology documented | capacity-baseline.md |

Production replica increase and staging stress campaigns remain explicit follow-ups, not blockers for adapter correctness on a single-replica deploy.
