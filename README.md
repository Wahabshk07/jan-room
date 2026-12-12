# Orpheo

A collaborative listening platform where people join public or private rooms and listen to synchronized media together.

> **Start here:** follow the diagrams, then open the README inside the folder you need. Every tracked directory has a local folder guide.

## Project map

| Area | Responsibility | Guide |
|---|---|---|
| Applications | Deployable web and API apps | [apps/](apps/README.md) |
| API | REST, auth, rooms, music and realtime gateway | [apps/api/](apps/api/README.md) |
| Web | Next.js UI and authentication BFF | [apps/web/](apps/web/README.md) |
| Shared contracts | Client/server TypeScript contracts | [packages/contracts/](packages/contracts/README.md) |
| Documentation | Architecture, implementation and operations | [docs/](docs/README.md) |
| Automation | CI and load-test workflows | [.github/](.github/README.md) |
| Tests | E2E and load-test tooling | [tests/](tests/README.md) |

## Follow the workflows

### Authentication and session lifecycle

```mermaid
flowchart TD
 A[Browser login form] --> B[Next.js BFF auth route]
 B --> C[NestJS Auth API]
 C --> D[Validate credentials]
 D --> E[Create server session]
 E --> F[HttpOnly refresh cookie]
 F --> G[Short-lived access data]
 G --> H[Authenticated web session]
```

Code path: [login page](apps/web/src/app/login/README.md) → [BFF auth routes](apps/web/src/app/api/bff/auth/README.md) → [API auth feature](apps/api/src/auth/README.md).

### Join a room and synchronize playback

```mermaid
flowchart TD
 A[Room page] --> B[Web realtime hook]
 B --> C[Socket.IO music namespace]
 C --> D[Verify access token and active session]
 D --> E[Authorize room membership]
 E --> F[Load queue playback and messages]
 F --> G[Join Socket.IO room]
 G --> H[Receive room events]
 I[Playback command] --> J[Validate membership and DTO]
 J --> K[Persist versioned playback state]
 K --> L[Broadcast committed snapshot]
 L --> M[Clients reconcile local playback]
```

Code path: [room routes](apps/web/src/app/rooms/README.md) → [music hook](apps/web/src/hooks/README.md) → [API music feature](apps/api/src/music/README.md) → [social features](apps/api/src/social/README.md).

### Data and runtime boundaries

```mermaid
flowchart LR
 WEB[Next.js web] -->|REST and BFF| API[NestJS API]
 WEB <-->|Socket.IO| RT[Music gateway]
 API --> DB[(PostgreSQL via Prisma)]
 RT --> DB
 API --> REDIS[(Redis where configured)]
 TYPES[Shared contracts] -. TypeScript types .-> WEB
 TYPES -. TypeScript types .-> API
```

PostgreSQL owns durable application data. Socket.IO transports events; it is not the source of truth. Redis supports ephemeral coordination/rate limiting where configured.

## Workflow navigation

<details><summary><strong>Authentication and account recovery</strong></summary>

- [Web routes](apps/web/src/app/README.md)
- [BFF auth routes](apps/web/src/app/api/bff/auth/README.md)
- [Web session helpers](apps/web/src/lib/README.md)
- [API auth services and guards](apps/api/src/auth/README.md)
- [Auth DTOs](apps/api/src/auth/dto/README.md)
</details>

<details><summary><strong>Rooms, invites and membership</strong></summary>

- [Web room routes](apps/web/src/app/rooms/README.md)
- [API rooms feature](apps/api/src/rooms/README.md)
- [Room DTOs](apps/api/src/rooms/dto/README.md)
- [Database schema and migrations](apps/api/prisma/README.md)
</details>

<details><summary><strong>Music, queue, playback and realtime</strong></summary>

- [Room music page](apps/web/src/app/rooms/[roomId]/music/README.md)
- [Realtime hook](apps/web/src/hooks/README.md)
- [API music feature](apps/api/src/music/README.md)
- [Playback DTOs](apps/api/src/music/dto/README.md)
- [Social queue and chat](apps/api/src/social/README.md)
</details>

<details><summary><strong>Quality, operations and deployment</strong></summary>

- [CI workflows](.github/workflows/README.md)
- [Browser E2E tests](apps/web/e2e/README.md)
- [Load test scenarios](tests/load/README.md)
- [Architecture guides](docs/architecture/README.md)
- [Operations runbooks](docs/operations/README.md)
- [Deployment guide](DEPLOYMENT.md)
</details>

## Local development

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm --filter @orpheo/api db:migrate
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1
- Liveness: http://localhost:4000/api/v1/health
- Readiness: http://localhost:4000/api/v1/health/ready

Useful checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`, and `pnpm --filter @orpheo/web test:e2e`.

## Architecture and safety notes

- Refresh credentials are handled through the web BFF's HttpOnly cookie; do not move them into localStorage or client-persisted state.
- Each client plays its own provider-authorized media; the API does not relay copyrighted audio.
- Existing architecture docs describe host-only playback controls. Confirm current service authorization before changing or documenting playback permissions.
- The API uses the Socket.IO Redis adapter. Keep `API_REPLICAS=1` until sticky sessions (or websocket-only clients) are verified; cross-instance broadcast/presence are covered by `apps/api/src/realtime/redis-io.adapter.spec.ts`.

## Folder documentation standard

Each folder README explains purpose, direct files, child folders and a safe change workflow. When adding/moving a folder, update its README and links here. Diagrams must describe code that exists; label future designs as planned.
