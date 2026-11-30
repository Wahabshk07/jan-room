# Phase 3 — Rooms, membership, and invitations

## Scope

Phase 3 delivers durable room management and access control. Playback commands, queue management, Socket.IO room events, and synchronized audio remain Phase 4.

## Data model

- `Room`: name, description, visibility, capacity, creator, timestamps.
- `RoomMember`: unique room/user membership with HOST or MEMBER role.
- `RoomInvite`: SHA-256 token hash, expiration, optional maximum uses, use counter, and revocation timestamp.

Invitation secrets are generated with 256 bits of cryptographic randomness. The raw token is returned once when created; only its SHA-256 hash is persisted.

## API

All routes are under `/api/v1`.

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/rooms` | Public | Search/paginate public rooms |
| GET | `/rooms/:roomId` | Public / member for private | Room details |
| POST | `/rooms` | Authenticated | Create room; creator becomes host |
| GET | `/rooms/mine` | Authenticated | List current user's rooms |
| PATCH | `/rooms/:roomId` | Host | Update room |
| DELETE | `/rooms/:roomId` | Host | Delete room |
| POST | `/rooms/:roomId/join` | Authenticated | Join public room |
| POST | `/rooms/:roomId/leave` | Member | Leave room; host must delete or transfer ownership |
| GET | `/rooms/:roomId/members` | Member | List members |
| POST | `/rooms/:roomId/invites` | Host | Create invitation |
| GET | `/rooms/:roomId/invites` | Host | List invitation status (never returns token hashes) |
| DELETE | `/rooms/:roomId/invites/:inviteId` | Host | Revoke invitation |
| POST | `/rooms/invites/accept` | Authenticated | Accept invitation |

## Consistency and security

- A unique database constraint prevents duplicate room membership.
- Membership changes and invite usage claims execute in database transactions.
- Room capacity is reserved with a conditional atomic update of `member_count`; database checks prevent the count exceeding capacity.
- Room creation atomically creates the host membership.
- Private rooms are omitted from public discovery and return 404 to non-members.
- Only the host can update/delete rooms or create/revoke invitations.
- A host cannot leave their room; ownership transfer is intentionally not part of this phase.
- Invitation tokens are never stored in plaintext; links expire and can have a bounded use count.
- Responses expose member count using the relational count, not an untrusted client value.

## Web experience

- Public room discovery with search and pagination.
- Authenticated room creation with public/private visibility and capacity.
- Room details, member list, join/leave, room editing, host invite creation/listing/revocation, and room deletion.
- Invite acceptance flow; authentication redirects back to the invitation URL.

## Validation

Run locally:

```bash
pnpm install
docker compose up -d
pnpm --filter @jam-room/api db:migrate
pnpm --filter @jam-room/api db:generate
pnpm --filter @jam-room/api test
pnpm lint
pnpm typecheck
pnpm build
pnpm --filter @jam-room/web exec playwright install chromium
pnpm --filter @jam-room/web test:e2e
```

The API test suite includes service-level tests and database-backed HTTP integration coverage for registration, room creation, authorization, discovery, capacity, duplicate joins, private-room access, invitation limits/revocation, and deletion. Browser tests cover public discovery, authenticated room creation, and host invitation controls.

## Not in this phase

- Host transfer and co-hosts
- Room chat and realtime presence
- Playback queue and playback state
- Socket.IO room events
- Music provider integrations
- Moderation/reporting and automated abuse controls
