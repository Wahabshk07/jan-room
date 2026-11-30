# Phase 1 — repository foundation

## Included

- pnpm workspace and Turborepo
- Next.js web starter with Jam Room landing and discovery UI
- NestJS API with environment validation and liveness/readiness endpoints
- PostgreSQL and Redis local services
- Shared playback and socket contracts
- GitHub Actions typecheck/build workflow

## Run locally

1. Install Node.js 22 LTS and pnpm 10.24 (Corepack is recommended).
2. Copy .env.example to .env and replace the development JWT secrets with random values of at least 32 characters.
3. Start infrastructure: docker compose up -d.
4. Install dependencies: pnpm install.
5. Start apps: pnpm dev.

Web: http://localhost:3000  
API liveness: http://localhost:4000/api/v1/health  
API readiness: http://localhost:4000/api/v1/health/ready

Readiness intentionally fails until PostgreSQL and Redis are reachable. Liveness remains independent of those dependencies.

## Next implementation phase

Add database schema/migrations and repositories, then implement identity, room membership and invitation authorization before exposing state-changing realtime events. The current landing page preview cards are static and are not live room data.
