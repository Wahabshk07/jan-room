#!/usr/bin/env bash
# Production-like smoke against a running API (and optional web origin).
# Usage: API_URL=http://127.0.0.1:4000 WEB_URL=http://127.0.0.1:3000 ./scripts/release-smoke.sh
set -euo pipefail

API_URL="${API_URL:-http://127.0.0.1:4000}"
WEB_URL="${WEB_URL:-}"
API="${API_URL%/}/api/v1"

fail() { echo "FAIL: $*" >&2; exit 1; }
ok() { echo "ok: $*"; }

code="$(curl -sS -o /tmp/orpheo-live.json -w '%{http_code}' --max-time 10 "$API/health" || true)"
[ "$code" = "200" ] || fail "liveness http=$code"
ok "liveness"

code="$(curl -sS -o /tmp/orpheo-ready.json -w '%{http_code}' --max-time 10 "$API/health/ready" || true)"
[ "$code" = "200" ] || fail "readiness http=$code body=$(head -c 200 /tmp/orpheo-ready.json)"
ok "readiness"

code="$(curl -sS -o /tmp/orpheo-rooms.json -w '%{http_code}' --max-time 10 "$API/rooms?limit=1" || true)"
[ "$code" = "200" ] || fail "public rooms list http=$code"
ok "rooms list"

if [ -n "$WEB_URL" ]; then
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "${WEB_URL%/}/" || true)"
  [ "$code" = "200" ] || fail "web home http=$code"
  ok "web home"
fi

echo "release-smoke=passed api=$API_URL${WEB_URL:+ web=$WEB_URL}"
