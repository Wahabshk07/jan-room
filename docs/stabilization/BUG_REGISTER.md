# Orpheo Bug Register

Status meanings: **Fixed and verified** = closed with phase regression coverage; **Accepted risk** = known policy/limitation tracked for a later change; **Open** = still needs work.

| ID | Priority | Area | Finding | Status | Verification |
|---|---|---|---|---|---|
| JR-001 | P1 | Socket authorization | Protected socket events must re-check persisted membership, not only in-memory room sets. | Fixed and verified (#29/#30) | Membership eviction + gateway access checks |
| JR-002 | P1 | Playback concurrency | Concurrent PLAY/PAUSE/NEXT must not double-advance or accept stale versions. | Fixed and verified (#31) | Concurrency / stale-version API tests |
| JR-003 | P1 | Queue concurrency | Parallel queue inserts need transactional position allocation / retry. | Fixed and verified (#31) | Parallel insert coverage in music/queue suites |
| JR-004 | P1 | Queue integrity | Removing items must keep playback/order consistent. | Fixed and verified (#31) | Queue mutation tests |
| JR-005 | P1 | Chat pagination | Equal `createdAt` values need a compound cursor. | Fixed and verified (#32) | Chat pagination tests |
| JR-006 | P1 | Session lifecycle | Access tokens must bind to a revocable session id for sockets. | Fixed and verified (#29) | Session revocation + socket sweep |
| JR-007 | P1 | Room capacity | `memberCount` must stay consistent across join/leave/invite/delete. | Fixed and verified (#30) | Capacity / membership e2e + API tests |
| JR-008 | P1 | Realtime scaling | Multi-process Socket.IO needs a Redis adapter. | Fixed and verified (#34) | Dual-node adapter tests; keep `API_REPLICAS=1` until sticky LB proof |
| JR-009 | P2 | Rate limiting | Redis limiter fails closed with 503 when Redis is unavailable. | Accepted risk | Documented in security + incident runbooks |
| JR-010 | P2 | Presence | Presence uses room `fetchSockets()` then dedupes user IDs. | Fixed and verified (#34/#32) | Adapter + multi-tab e2e |

Do not reopen a fixed item without a failing regression. Production release still requires the human approval block in `docs/operations/release-checklist.md`.
