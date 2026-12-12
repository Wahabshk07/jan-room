#!/usr/bin/env bash
# Logical PostgreSQL backup for the local Compose database.
# Usage: ./scripts/db-backup.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${BACKUP_DIR:-$ROOT_DIR/.data/backups}"
CONTAINER="${POSTGRES_CONTAINER:-orpheo-postgres}"
DB_USER="${POSTGRES_USER:-orpheo_admin}"
DB_NAME="${POSTGRES_DB:-orpheo}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$OUT_DIR/orpheo-$STAMP.sql.gz"

mkdir -p "$OUT_DIR"
if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER"; then
  echo "PostgreSQL container '$CONTAINER' is not running" >&2
  exit 1
fi

docker exec "$CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" --no-owner --no-acl | gzip > "$FILE"
BYTES="$(wc -c < "$FILE" | tr -d ' ')"
if [ "$BYTES" -lt 100 ]; then
  echo "Backup looks empty ($BYTES bytes): $FILE" >&2
  exit 1
fi

echo "$FILE"
echo "bytes=$BYTES"
