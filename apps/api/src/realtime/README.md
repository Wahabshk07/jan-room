# realtime

> Folder guide · Path: `apps/api/src/realtime/`

## Purpose

Shared Socket.IO transport adapters. The Redis adapter publishes room broadcasts across API replicas so presence, chat, playback and queue events stay coherent behind a load balancer.

## Files

- `redis-io.adapter.ts` — Nest `IoAdapter` that attaches `@socket.io/redis-adapter` to the music namespace.
- `redis-io.adapter.spec.ts` — Cross-instance broadcast verification against local Redis.

## Operations notes

- Redis Pub/Sub is trusted infrastructure; do not expose Redis to untrusted networks.
- Multi-replica deployments still need sticky sessions for HTTP long-polling, or websocket-only clients.
- `fetchSockets()` used for presence walks every replica through the Redis adapter.

## Navigation

- [Parent folder guide](../README.md)
