# Orpheo Artist Studio

Separately deployable Next.js frontend on port 3001. Talks to the Nest API through same-origin BFF routes under `/api/bff/*`.

## Local development
- Ensure root `.env` includes `API_URL` (Nest origin) and `CORS_ORIGINS` with `http://localhost:3001`.
- Run `pnpm --filter @orpheo/artist-web dev` from the repository root.
- Open `http://localhost:3001`.

## Access workflow
1. An artist applies with account + profile details via `/register` → `POST /api/v1/artists/portal/register`.
2. Backend creates a `PENDING_REVIEW` application; registration does not issue a session or assign `ARTIST`.
3. Applicant lands on `/application-pending`. Pending login redirects there as well.
4. An operator/admin signs in and reviews applications at `/operator`.
5. Approval grants `ARTIST` and unlocks Artist Studio (`/studio`).

Refresh cookie: `orpheo_artist_refresh` (HttpOnly). Origin is a CSRF signal only; backend roles are authoritative.

## Roles
- LISTENER: Orpheo account without Artist Studio access.
- ARTIST: granted only by operator approval while application stays `APPROVED`.
- OPERATOR: can review applications.
- ADMIN: Artist Studio and operator tools.

Bootstrap the first operator with the SQL procedure in `apps/api/src/artists/README.md`.
