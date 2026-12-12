# Security baseline notes

Companion to GitHub [#44](https://github.com/Wahabshk07/orpheo/issues/44). Auth, membership and socket authorization were hardened in closed phases [#29](https://github.com/Wahabshk07/orpheo/issues/29)–[#33](https://github.com/Wahabshk07/orpheo/issues/33).

## Already enforced

- Refresh cookies: HttpOnly, `SameSite=Lax`, `Secure` in production, path-scoped.
- Cookie-mutating auth routes require an allowlisted `Origin`.
- Socket events re-check session activity and persisted room membership (join is not authorization).
- Redis rate limits fail closed when Redis is unavailable.
- Environment validation rejects weak JWT secrets and production without email delivery credentials.
- API JSON/urlencoded bodies capped at 256 KB at bootstrap.
- Baseline response headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-DNS-Prefetch-Control`, `Cross-Origin-Resource-Policy`.

## Dependency audit (local, 2026-12-12)

`pnpm audit --prod` reported vulnerabilities concentrated in Sanity Studio transitive packages (`apps/studio`). Treat Studio as an operator-only surface; do not expose it publicly without a separate hardening pass. Re-run audit before each production release and record critical/high findings with mitigations.

## Still open for #44

- Full authorization matrix regression pack for cross-user/cross-room HTTP + socket paths
- CSRF story for any future cookie-authenticated mutating BFF routes beyond Origin checks
- Production CORS/header verification against the live Vercel/API hosts
- Upload/media stream negative access tests beyond existing Phase 5 coverage
