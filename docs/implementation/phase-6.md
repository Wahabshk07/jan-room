# Phase 6 — Social listening

## Included
- Authenticated room chat with persisted message history and Socket.IO delivery.
- Listener presence reports unique authenticated users rather than counting browser tabs.
- Per-member up/down votes on queue entries; one current vote per member and item.
- Queue display ordered by vote score, with original queue order as the tie-breaker.
- Host-only manual queue movement remains available through the API.
- Existing provider behavior is unchanged: YouTube uses its official embedded player; Spotify remains search-and-link-out only.

## API
- `GET /api/v1/rooms/:roomId/messages` — latest 50 messages; optional ISO `before` cursor.
- `POST /api/v1/rooms/:roomId/messages` — `{ "content": "..." }`, 1–1000 characters.
- `GET /api/v1/rooms/:roomId/collaborative-queue` — queue with score, voteCount and myVote.
- `POST /api/v1/rooms/:roomId/queue/:itemId/vote` — `{ "value": 1 }` or `{ "value": -1 }`.
- `POST /api/v1/rooms/:roomId/queue/:itemId/move` — host only; `{ "direction": "UP" }` or `DOWN`.

## Socket events
- `chat:send` with `{ roomId, content }`; server validates membership, persists, and broadcasts `chat:message`.
- `chat:message` is delivered to authorized room listeners.
- `room:presence` reports `onlineCount` and unique `userIds`.
- `queue:changed` publishes the vote-ranked queue state.

All endpoints and socket events require a valid access token and room membership. Messages are plain text, capped at 1000 characters, and rendered as text (not HTML).

## Apply migration
Run `pnpm --filter @jam-room/api db:deploy`, then `pnpm --filter @jam-room/api db:generate`.

## Deliberate follow-ups
- Redis Socket.IO adapter for multi-instance deployments.
- Message moderation, reporting, retention controls and rate limiting.
- Presence heartbeat/last-seen status and profile avatars in room chrome.
- Dedicated browser E2E coverage for two authenticated users in the same room.
