# Jam Room Artist Studio

A separately deployable Next.js frontend in the monorepo, running on port 3001. It uses the existing NestJS API for authentication and artist profile persistence.

## Local development

- Set `API_URL` to the Nest API origin (for example `http://localhost:4000`).
- From the repository root run `pnpm --filter @jam-room/artist-web dev`.
- Open `http://localhost:3001`.

The artist profile is private to the authenticated account. Verification, music publishing, analytics, earnings and partnership payouts are not represented as implemented features in this initial onboarding slice.