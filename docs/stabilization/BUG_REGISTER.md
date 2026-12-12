# Orpheo Bug Register

Status meanings: **Confirmed in source** = directly visible implementation risk; **Needs reproduction** = impact/conditions not yet proven at runtime; **Fixed, unverified** = code changed but tests not yet run.

| ID | Priority | Area | Finding | Status | Required verification |
|---|---|---|---|---|---|
| JR-001 | P1 | Socket authorization | Playback, chat and queue refresh previously trusted client.data.roomIds after room join without rechecking persisted membership. | Fixed, unverified on stabilization branch | Remove membership while socket remains connected; protected events must fail and no room data should be emitted. |
| JR-002 | P1 | Playback concurrency | Concurrent commands could derive from stale playback state and duplicate NEXT progression. | Fix implemented on `feature/phase-3-playback-engine`; CI and DB concurrency verification pending | Concurrent PLAY/PAUSE/NEXT tests; assert stale commands return latest state, versions increase once, and one NEXT transition wins. |
| JR-003 | P1 | Queue concurrency | addQueueItem calculates max position/count in a serializable transaction; verify P2034 retry and unique-position behavior under parallel inserts. | Needs reproduction | Parallel insert test at normal and full queue boundaries. |
| JR-004 | P1 | Queue integrity | removeQueueItem deletes without a transaction to reconcile positions/current playback semantics. | Confirmed design gap; impact depends on ordering contract | Remove middle/current item and verify no stale progression or invalid ordering. |
| JR-005 | P1 | Chat pagination | messages cursor filters only createdAt and orders only createdAt; equal timestamps can be skipped between pages. | Confirmed in source | Create messages with identical timestamps; paginate using compound (createdAt,id) cursor. |
| JR-006 | P1 | Session lifecycle | access JWT contains user identity but no session identifier; socket checks JWT expiry but cannot directly verify refresh-session revocation. | Confirmed in source | Revoke session while socket connected; protected operations must stop immediately or within documented revocation SLA. |
| JR-007 | P1 | Room capacity | RoomService maintains memberCount in join/leave/invite flows; audit every membership mutation and reconcile counters against actual memberships. | Needs full call-site audit | Concurrent joins, invite acceptance, leave, user deletion and room deletion tests. |
| JR-008 | P1 | Realtime scaling | In-process Socket.IO rooms could not fan out across API processes. | Fixed; dual-node Redis adapter broadcast + presence tests pass. Keep API_REPLICAS=1 until sticky sessions are proven at a balancer. | Optional: dual API behind sticky LB in staging before raising replicas. |
| JR-009 | P2 | Rate limiting | Redis limiter fails closed with 503 when Redis is unavailable. | Confirmed behavior; policy decision required | Redis outage tests and product decision on fail-closed vs bounded local fallback per operation. |
| JR-010 | P2 | Presence | Presence uses room `fetchSockets()` then dedupes user IDs. | Multi-instance fetchSockets verified in `redis-io.adapter.spec.ts`; multi-tab covered by web e2e. | Optional: dual-API presence under sticky LB. |

Do not close an item solely because code was changed. Close only after a regression test passes and the relevant workflow is verified.
