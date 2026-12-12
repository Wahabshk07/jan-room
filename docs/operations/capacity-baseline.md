# Capacity baseline

Filed results for GitHub [#34](https://github.com/Wahabshk07/orpheo/issues/34). Topology under test: single API process, Compose PostgreSQL 17 + Redis 7 on localhost, Socket.IO Redis adapter enabled, `API_REPLICAS=1`.

## Agreed SLO targets

| Signal | Target |
| --- | --- |
| HTTP failure rate | < 1% |
| HTTP p95 | < 500 ms |
| HTTP p99 | < 1 s |
| Dropped k6 iterations | 0 |
| Socket join + chat fan-out | success for ≥2 clients |

## Local HTTP smoke (3 runs, 2026-12-12)

Command:

```bash
BASE_URL=http://127.0.0.1:4000 PROFILE=smoke HOLD_DURATION=20s RAMP_DURATION=5s \
  PREALLOCATED_VUS=10 MAX_VUS=20 k6 run tests/load/rooms.k6.js
```

| Run | Checks | HTTP fail rate | p95 | Notes |
| ---: | ---: | ---: | ---: | --- |
| 1 | 330/330 | 0% | ~20.4 ms | smoke 15s hold |
| 2 | 330/330 | 0% | ~18.9 ms | smoke 15s hold |
| 3 | 332/332 | 0% | ~18.8 ms | smoke 15s hold |

Lowest stable local smoke result: **0% errors, p95 ≈ 19–20 ms** (well under 500 ms). Do not treat these numbers as production capacity.

## Realtime verification

- Cross-instance broadcast + presence `fetchSockets`: `pnpm --filter @orpheo/api exec jest --runInBand src/realtime/redis-io.adapter.spec.ts`
- Redis pause recovery: same suite (`CLIENT PAUSE` then resume delivery)
- Authenticated chat fan-out: `pnpm --filter @orpheo/api exec node ./scripts/realtime-load.mjs`

## Tested deployment topology

```
Browser / k6 → single Nest API (:4000)
                 ├─ PostgreSQL (:5432)
                 └─ Redis (:6379)  ← Socket.IO adapter Pub/Sub + rate limits
```

Multi-replica API remains blocked in production Compose/Terraform (`API_REPLICAS=1`) until sticky sessions or websocket-only clients are proven behind a real load balancer. Automated dual-node Socket.IO tests already prove adapter fan-out and presence aggregation.

## Bottlenecks observed (local)

- No HTTP threshold breaches at smoke rate; bottleneck not reached.
- First expected local bottlenecks under stress: PostgreSQL connection wait, Redis Pub/Sub fan-out for hot rooms, then Node event-loop during large room broadcasts.
- Correlate future stress runs with `/api/v1/metrics`, `pg_stat_activity`, and Redis `INFO stats`.
