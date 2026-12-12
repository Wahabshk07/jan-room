#!/usr/bin/env bash
# Poll API readiness and POST a privacy-safe alert payload when unhealthy.
# Usage: HEALTH_URL=http://127.0.0.1:4000/api/v1/health/ready ALERT_WEBHOOK_URL=https://hooks.example/… ./scripts/health-alert.sh
set -euo pipefail

HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/api/v1/health/ready}"
TIMEOUT_SECONDS="${HEALTH_TIMEOUT_SECONDS:-5}"
WEBHOOK="${ALERT_WEBHOOK_URL:-}"

BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT

STATUS_CODE="$(curl -sS -o "$BODY_FILE" -w '%{http_code}' --max-time "$TIMEOUT_SECONDS" "$HEALTH_URL" || true)"
BODY="$(tr -d '\n' < "$BODY_FILE" | head -c 500)"

if [ "$STATUS_CODE" = "200" ]; then
  echo "status=ok http=$STATUS_CODE"
  exit 0
fi

echo "status=alert http=$STATUS_CODE body=$BODY" >&2
if [ -z "$WEBHOOK" ]; then
  echo "ALERT_WEBHOOK_URL unset; alert logged only" >&2
  exit 2
fi

PAYLOAD="$(printf '{"text":"Orpheo readiness alert","httpStatus":%s,"healthUrl":"%s","body":%s}' \
  "${STATUS_CODE:-0}" "$HEALTH_URL" "$(python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))' <<<"$BODY")")"
curl -sS -X POST -H 'Content-Type: application/json' --max-time 10 -d "$PAYLOAD" "$WEBHOOK" >/dev/null
exit 2
