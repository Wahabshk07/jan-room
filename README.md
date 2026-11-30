# Jam Room

A collaborative listening platform where people join public or private rooms and listen to the same music in sync.

## Stack

- Web: Next.js App Router, React, TypeScript, Tailwind CSS
- API: NestJS, REST, Socket.IO transport foundation
- Data: PostgreSQL, Redis
- Workspace: pnpm + Turborepo
- Shared contracts: TypeScript package for web and future React Native clients

## Product rules

- Playback is server-authoritative and controlled by the room host.
- Public and private rooms are supported.
- Each client plays its own provider-authorized audio stream; the backend does not relay music.
- Music provider selection requires explicit commercial and synchronized-listening rights.

## Quick start

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm dev
```

- Web: http://localhost:3000
- API liveness: http://localhost:4000/api/v1/health
- API readiness: http://localhost:4000/api/v1/health/ready

See docs/architecture/phase-1.md and docs/architecture/overview.md.

## Project status

Phase 1 establishes the monorepo, first web experience, API bootstrap, local infrastructure, shared contracts, and CI. Authentication, room CRUD, persistence schema/migrations, music-provider integration, and synchronized playback are subsequent implementation milestones.
