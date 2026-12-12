# Security baseline notes

Companion to GitHub [#44](https://github.com/Wahabshk07/orpheo/issues/44). Auth, membership and socket authorization were hardened in closed phases [#29](https://github.com/Wahabshk07/orpheo/issues/29)–[#33](https://github.com/Wahabshk07/orpheo/issues/33).

## Enforced controls

- Refresh cookies: HttpOnly, `SameSite=Lax`, `Secure` in production, path-scoped.
- Cookie-mutating auth routes require an allowlisted `Origin` (`isAllowedOrigin`); missing Origin allowed for non-browser clients.
- Socket events re-check session activity and persisted room membership (join is not authorization).
- Redis rate limits fail closed when Redis is unavailable.
- Environment validation rejects weak JWT secrets and production without email delivery credentials.
- API JSON/urlencoded bodies capped at 256 KB at bootstrap.
- Baseline response headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-DNS-Prefetch-Control`, `Cross-Origin-Resource-Policy`.

## Regression coverage

| Area | Spec |
| --- | --- |
| Origin rejection on refresh | `security-matrix.e2e.spec.ts` |
| Non-member private room queue/playback/messages | `security-matrix.e2e.spec.ts` |
| Upload audio stream denial for non-owners | `security-matrix.e2e.spec.ts` + `music.service.spec.ts` |
| Oversized JSON → 413 | `security-matrix.e2e.spec.ts` |
| Logout invalidates refresh cookie | `security-matrix.e2e.spec.ts` + `auth.e2e.spec.ts` |
| Socket revoked session / membership eviction | `music.gateway.spec.ts` |
| Allowlist helper | `allowed-origins.spec.ts` |

## Dependency audit (2026-12-12)

`pnpm audit --prod` reported findings concentrated in Sanity Studio transitive packages (`apps/studio`).

| Severity | Mitigation |
| --- | --- |
| Critical / high in Studio deps | Studio is an **operator-only** CMS surface, not public listener traffic. Do not expose Studio publicly without auth at the edge. Track upstream Sanity upgrades; not a listener-API exploit path. |
| Remaining moderate/low | Re-run `pnpm audit --prod` before each production release; upgrade when patches are available. |

No unresolved critical/high findings on the public API/web listener path without documented mitigation.

## Production verification checklist

- Confirm live `CORS_ORIGINS` / `WEB_URL` match deployed frontends exactly.
- Confirm API response headers on production health endpoint.
- Confirm refresh cookies are `Secure` over HTTPS.
