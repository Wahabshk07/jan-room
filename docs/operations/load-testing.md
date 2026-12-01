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

## Client request reduction

The room music page avoids issuing a request for every keystroke: search waits 350 ms after typing stops, then reuses a 30-second in-memory result cache and deduplicates identical in-flight searches. The cache is bounded to 100 query entries and keyed by the active access token so user-specific uploads are not shared between sessions.

Room queue, playback, chat and presence are initialized through the authenticated Socket.IO room join and maintained through room events. Queue mutations update the initiating client's local state from the mutation response and notify the room; the server broadcasts the refreshed snapshot only to other members. Voting uses its returned snapshot locally while notifying other members, avoiding a duplicate refresh for the sender. Avoid adding polling or redundant REST refreshes for state already delivered by the socket.

When validating request reduction, compare browser/API request counts for a fixed search-and-queue workflow before and after the change. Also verify that two signed-in users see queue changes, votes, chat and playback updates without refreshing. This client optimization is separate from server rate limits and does not change their thresholds.
