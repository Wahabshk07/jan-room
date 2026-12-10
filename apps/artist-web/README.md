# Jam Room Artist Studio

A separately deployable Next.js frontend in the monorepo. Local development runs on port 3001 and uses the existing NestJS API through same-origin BFF routes.

## Local development
- Set `API_URL` to the Nest API origin (for example `http://localhost:4000`).
- Run `pnpm --filter @jam-room/artist-web dev` from the repository root.
- Open `http://localhost:3001`.

## Access workflow
1. An artist applies using a new or existing Jam Room account and submits their artist profile.
2. The backend creates an application with `PENDING_REVIEW`; registration does not issue an authenticated session or assign ARTIST.
3. An operator or admin signs in and reviews applications at `/operator`.
4. Approval grants ARTIST role and changes the application status in one database transaction.
5. Artist Studio login and every protected API request check current database authorization.

The Origin header is only a CSRF signal and is never treated as proof of a user's role. Backend authorization is authoritative.

## Roles
- LISTENER: normal Jam Room account, no Artist Studio access.
- ARTIST: granted only by operator approval; application must remain APPROVED.
- OPERATOR: can review artist applications; cannot access artist profile endpoints by virtue of operator status alone.
- ADMIN: can access Artist Studio and operator review tools.

The first operator must be provisioned by a trusted database administrator using the documented SQL bootstrap procedure in `apps/api/src/artists/README.md`. There is no public role-escalation endpoint.

## Not included yet
Music uploads/releases, verification documents, real analytics, partnership offers, earnings and payouts are separate future phases. No sample analytics are presented as real data.
