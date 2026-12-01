# Jam Room

A collaborative listening platform where people join public or private rooms and listen to the same music in sync.

## Stack

- Web: Next.js App Router, React, TypeScript, Tailwind CSS
- API: NestJS, REST, Socket.IO
- Data: PostgreSQL, Prisma ORM, Redis
- Workspace: pnpm + Turborepo
- Shared contracts: TypeScript package for web and future React Native clients

## Product rules

- Playback is server-authoritative and controlled by the room host.
- Public and private rooms are supported.
- Each client plays its own provider-authorized audio stream; the backend does not relay music.
- Music provider selection requires explicit commercial and synchronized-listening rights.

## Local development

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm --filter @jam-room/api db:migrate
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1
- API liveness: http://localhost:4000/api/v1/health
- API readiness: http://localhost:4000/api/v1/health/ready

The API and web app read the root `.env`. Use unique random values for JWT secrets outside local development. Keep `API_REPLICAS=1`: Socket.IO currently uses the in-process adapter, so multiple API replicas are not supported until a shared Redis adapter is configured.

## Authentication endpoints

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me` (Bearer access token)

Access tokens are short-lived and held in web application memory. Refresh tokens are opaque, rotated on use, stored hashed in PostgreSQL, and sent only through an HttpOnly cookie.

See `docs/architecture/overview.md`, `docs/architecture/phase-1.md`, `docs/implementation/phase-2.md`, `docs/implementation/phase-3.md`, and `docs/implementation/phase-4.md`.
