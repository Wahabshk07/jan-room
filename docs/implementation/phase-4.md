# Phase 4 — Music providers, uploads, queue and playback

## Scope in this first implementation slice

- Provider adapter contract and registry with duplicate-provider protection.
- Catalog-backed royalty-free provider boundary; only catalog records with explicit license metadata should be published.
- User-upload adapter and private local storage abstraction, designed to be replaced by S3-compatible storage.
- Audio upload endpoint with a 25 MB limit, content-signature validation (MP3, WAV, FLAC, M4A), rights confirmation, private per-user access and non-public streaming.
- Persistent room queue and server-authoritative playback snapshot in PostgreSQL.
- Host-only playback controls; queue items can be removed by their creator or the host.
- Versioned playback state with server timestamp anchor for client drift correction.

## API

- `GET /api/v1/music/providers`
- `GET /api/v1/music/tracks?q=&limit=`
- `POST /api/v1/music/uploads` multipart fields: `file`, `title`, optional `artist`, `licenseConfirmed=true`
- `GET /api/v1/music/tracks/:trackId/audio` (owner-only)
- `GET /api/v1/rooms/:roomId/music/tracks/:trackId/audio` (room members, only while queued or current)
- `GET /api/v1/rooms/:roomId/queue`
- `POST /api/v1/rooms/:roomId/queue` body: `{ "trackId": "..." }`
- `DELETE /api/v1/rooms/:roomId/queue/:itemId`
- `GET /api/v1/rooms/:roomId/playback`
- `POST /api/v1/rooms/:roomId/playback` actions: PLAY, PAUSE, SEEK, STOP, NEXT

## Realtime socket

Connect to `/music` with Socket.IO and pass the short-lived access token in `auth.token`. Join an authorized room with `room:join` and receive the initial queue/playback snapshot. Send `playback:command` with a room ID and validated command; the server enforces host authorization and broadcasts versioned `playback:state` events. Send `queue:changed` after a successful REST queue mutation to broadcast the authoritative queue. `room:presence` reports current connected sockets in the room. The web player ignores stale playback versions, calculates the target position from the server anchor and corrects drift when the difference exceeds 1.5 seconds.

## Provider policy

The backend never proxies Spotify or YouTube media. External providers must implement their official player/SDK and authorization flow. A provider adapter is registered independently and describes the provider's playback kind. Spotify and YouTube are intentionally not enabled until their account, policy and player requirements are implemented and verified.

## Operational notes

- Local storage is for development/single-node deployments. Production should configure a private S3-compatible storage implementation and private signed delivery.
- Upload duration is not inferred from the file header in this slice; uploaded tracks are stored with unknown duration (0 ms) until a trusted metadata worker is added.
- The royalty-free catalog is intentionally empty by default. Populate it with the curated importer: set `MUSIC_CATALOG_SEED_FILE` to a JSON manifest and run `pnpm --filter @jam-room/api db:seed:music`. Each entry requires a stable `id`, `title`, positive `durationMs`, `sourceFile` relative to the manifest, `licenseName`, `licenseUrl` and `attribution`. Only import music whose license explicitly permits the intended distribution and synchronized listening.
- Run Prisma migrations before deploying the API.
