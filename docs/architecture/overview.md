# Jam Room architecture

## Product constraints

- Commercially licensed music is the intended catalog. A provider must explicitly permit synchronized multi-user listening; catalog search access alone is not enough.
- Each listener plays an authorized source locally. The application does not relay copyrighted audio through the API or Socket.IO.
- Playback controls are host-only. The server owns the authoritative room playback snapshot.
- Public and private rooms are supported.
- Web is the first client. React Native will reuse the API and shared contracts.

## Initial topology

```text
Next.js web client
       | HTTPS / Socket.IO
NestJS API (REST + realtime gateway)
       |                 |
 PostgreSQL            Redis
 durable state         presence/cache/pub-sub
       |
 BullMQ worker (background jobs)
```

Start as a modular monolith. Do not introduce microservices, Kafka, or NATS before measurements justify them.

## State ownership

- PostgreSQL: users, rooms, memberships, invites, queues, playlists, messages, and durable playback snapshots.
- Redis: ephemeral presence, rate limits, short-lived coordination, and Socket.IO adapter Pub/Sub.
- Socket.IO: event transport only; it is not the source of truth.
- Client: local audio playback and drift correction against server timestamps.

The Socket.IO Redis adapter broadcasts between servers but does not persist room state or presence. With HTTP long-polling enabled, configure sticky sessions at the load balancer.

## Playback synchronization

A playback snapshot contains roomId, currentTrackId, status, positionMs, anchorAt (server Unix milliseconds), playbackRate, version, and updatedAt.

For a playing snapshot, expected position at server time t is:
positionMs + ((t - anchorAt) / 1000) * 1000 * playbackRate

Clients estimate server clock offset and periodically reconcile local playback. Drift correction thresholds must be tuned with real devices and network tests.

Every state-changing command must authenticate the user, verify room membership and host permission, carry an operation ID and expected version, commit a versioned state change, then broadcast the committed snapshot. Reconnects fetch a fresh snapshot; a version gap triggers resynchronization.

## Scaling

The initial API is stateless except for external stores. Add multiple API instances and the Socket.IO Redis adapter when load requires it. Keep database connection pools bounded. Load-test room fan-out, reconnect storms, hot rooms, and presence churn before selecting sharding or regional routing strategies.
