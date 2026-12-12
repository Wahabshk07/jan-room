# Orpheo load testing

## Scope

`tests/load/rooms.k6.js` measures public room discovery and optionally authenticated chat-history reads. It checks API liveness before load and dependency readiness afterward. When a test token and room ID are supplied, it samples chat-history reads once per 120 iterations so the test does not mistake the per-user API rate limit for server capacity.

This is an HTTP/API baseline. Pair it with `apps/api/scripts/realtime-load.mjs` for authenticated Socket.IO join and chat fan-out smoke. Neither script measures synchronized playback, provider APIs or media bandwidth. Aggregate Socket.IO counters at `/api/v1/metrics` do not measure event delivery latency or fan-out. Do not claim realtime capacity from the HTTP-only profile alone.

## Profiles

| Profile | Start rate | Hold target | Intended use |
| --- | ---: | ---: | --- |
| smoke | 1 RPS | 5 RPS | Verify the environment and script |
| baseline | 5 RPS | 25 RPS | Establish a repeatable baseline |
| stress | 25 RPS | 100 RPS | Find the first capacity limit in a dedicated environment |

The target can be overridden from the CLI with `TARGET_RPS` (1-500). Increase rates gradually; do not jump directly to the stress profile on a shared environment.

## Local run

Install Grafana k6 and start the API, PostgreSQL and Redis:

```bash
BASE_URL=http://127.0.0.1:4000 PROFILE=smoke k6 run tests/load/rooms.k6.js
```

Baseline profile:

```bash
BASE_URL=http://127.0.0.1:4000 PROFILE=baseline HOLD_DURATION=2m k6 run tests/load/rooms.k6.js
```

Authenticated room history:

```bash
BASE_URL=https://staging-api.example.com ACCESS_TOKEN='<short-lived-token>' ROOM_ID='<room-uuid>' PROFILE=baseline k6 run tests/load/rooms.k6.js
```

Never commit tokens. Use staging or a dedicated load environment. The GitHub Actions workflow is manual, accepts the same profiles and stores the k6 summary as an artifact. Remote targets must use HTTPS. Do not run an aggressive load against production without explicit approval.

## Socket.IO smoke

```bash
ACCESS_TOKEN='<short-lived-token>' ROOM_ID='<room-uuid>' BASE_URL=http://127.0.0.1:4000 \
  pnpm --filter @orpheo/api exec node ./scripts/realtime-load.mjs
```

Use at least two clients (`CLIENTS=2` default). The script joins every client to the room, sends a chat message from one socket, and asserts the other receives `chat:message`. This validates fan-out on the running topology; for multi-instance proof also run `pnpm --filter @orpheo/api test -- redis-io.adapter.spec.ts`.

## Pass criteria and reporting

The script enforces these initial thresholds for the measured workload:

- HTTP failure rate below 1%.
- Overall p95 below 500 ms and p99 below 1 s.
- Public room discovery p95 below 500 ms.
- No dropped iterations.

For each run, record achieved request rate, p50/p95/p99 latency, failure rate, dropped iterations, API CPU/memory, PostgreSQL CPU/connections/slow queries and Redis latency. A sustainable capacity result is the highest full hold stage meeting the SLO without resource saturation or rising errors. Repeat three times and use the lowest stable result.

A result applies only to the tested deployment size, region, database tier, cache, network and traffic mix. It is not a universal project RPS claim. This test alone does not identify the bottleneck; correlate it with application and infrastructure telemetry.

## Client request reduction

The room music page avoids issuing a request for every keystroke: search waits 350 ms after typing stops, then reuses a 30-second in-memory result cache and deduplicates identical in-flight searches. The cache is bounded to 100 query entries and keyed by the active access token so user-specific uploads are not shared between sessions.

Room queue, playback, chat and presence are initialized through the authenticated Socket.IO room join and maintained through room events. Queue mutations update the initiating client's local state from the mutation response and notify the room; the server broadcasts the refreshed snapshot only to other members. Voting uses its returned snapshot locally while notifying other members, avoiding a duplicate refresh for the sender. Avoid adding polling or redundant REST refreshes for state already delivered by the socket.

When validating request reduction, compare browser/API request counts for a fixed search-and-queue workflow before and after the change. Also verify that two signed-in users see queue changes, votes, chat and playback updates without refreshing. This client optimization is separate from server rate limits and does not change their thresholds.
