# Artist discovery readiness (#59)

## Reliability audit (engineering evidence)

Critical listening journeys were hardened in closed stabilization phases — no known critical auth, room-recovery, or playback-sync regressions remain in the CI-covered paths:

| Area | Issue | Coverage |
| --- | --- | --- |
| Auth / session / socket revocation | #29 | API + socket tests |
| Rooms / invites / capacity | #30 | API + Playwright |
| Playback / queue concurrency | #31 | Concurrency tests |
| Chat / presence / reconnect | #32 | Socket + Playwright recovery |
| Providers / uploads | #33 | Provider isolation + upload tests |
| Realtime scale | #34 | Redis adapter dual-node tests |
| Security | #44 | Security matrix e2e |
| Frontend quality / a11y | #45 | Desktop + mobile Playwright + axe |
| Observability / DR | #46 | Health, backups, alert wiring docs |
| Release readiness | #35 | Checklist; human deploy approval still required |

New defects found in production use should become separate bug issues with reproduction steps — do not reopen #59 for one-off fixes.

## Minimal public artist profile (product definition)

Until a dedicated public `/artists/[slug]` surface ships, treat the **approved artist profile** fields as the public contract:

- Stage name, city, genres
- Short bio (≤500 chars)
- Optional Instagram / Spotify / YouTube links
- Artwork/image only when the artist supplies a rights-cleared asset

Implemented today as `UpsertArtistProfileDto` + Artist Studio (`apps/artist-web`) after operator approval. Public marketing discovery for editorial features uses Sanity blog posts (`apps/studio` + `/blog`).

## Submission intake (no custom CRM)

1. Artist registers via Artist Studio portal (`POST /api/v1/artists/portal/register`).
2. Application sits in `PENDING_REVIEW`.
3. Operator reviews in Artist Studio operator UI / `PATCH .../operator/applications/:id/review`.
4. On `APPROVE`, artist gains `ARTIST` role and can edit profile; on reject/info-request/suspend, portal access rules in `ArtistAccessGuard` apply.

Manual campaign tracking: spreadsheet or Linear/GitHub project board keyed by application id + stage name. Do not build a custom CRM for #59.

## Editorial publishing

Sanity Studio is the editorial CMS. Workflow: [editorial-cms.md](./editorial-cms.md). Content engine formats: [content-engine.md](./content-engine.md).

## Consent / retention

[artist-submissions.md](./artist-submissions.md).

## Human validation still required

These acceptance items cannot be completed from the repo alone:

1. Review profile requirements with ≥5 artists and ≥5 listeners; record notes and adjust the field list if needed.
2. Confirm operators can run the intake + Studio publish loop on production credentials.
3. Do not introduce payments or infrastructure migrations under this issue.
