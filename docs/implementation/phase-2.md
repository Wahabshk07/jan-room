# Phase 2 — Identity, database, and authentication

## Delivered in this phase branch

- PostgreSQL Prisma schema and first migration for users, profiles, and refresh sessions.
- Prisma service/module shared across NestJS features.
- Registration and login with Argon2id password hashing.
- 15-minute signed access tokens and 30-day opaque refresh sessions.
- Refresh tokens are SHA-256 hashed at rest and rotated with a conditional database update to prevent replay.
- Refresh cookie is HttpOnly, SameSite=Lax, scoped to auth endpoints, and Secure in production.
- Auth endpoints: register, login, refresh, logout, and authenticated profile.
- DTO validation, generic invalid-credential errors, CORS credentials, and Origin validation on auth mutations.
- Next.js login/register pages and an in-memory auth context. The access token is not persisted in localStorage or browser storage.
- Unit tests for missing/invalid refresh sessions and unknown-user login.

## Local validation

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm --filter @jam-room/api db:migrate
pnpm --filter @jam-room/api test
pnpm typecheck
pnpm build
```

## Explicitly not part of Phase 2

Email verification, password reset, OAuth, MFA, device/session management UI, account deletion, and production abuse/rate-limit controls remain separate follow-up work. The app is not production-ready until those requirements, integration/E2E tests, and deployment secrets are reviewed.
