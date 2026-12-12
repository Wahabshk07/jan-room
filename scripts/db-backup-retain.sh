#!/usr/bin/env bash
# Keep the newest N Compose logical dumps under BACKUP_DIR.
# Usage: ./scripts/db-backup-retain.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${BACKUP_DIR:-$ROOT_DIR/.data/backups}"
KEEP="${BACKUP_KEEP:-7}"

mkdir -p "$OUT_DIR"
COUNT=0
DELETED=0
# Newest first; delete everything after the KEEP newest files.
while IFS= read -r file; do
  COUNT=$((COUNT + 1))
  if [ "$COUNT" -gt "$KEEP" ]; then
    rm -f "$file"
    echo "deleted=$file"
    DELETED=$((DELETED + 1))
  fi
done < <(ls -1t "$OUT_DIR"/orpheo-*.sql.gz 2>/dev/null || true)

RETAINED=$((COUNT - DELETED))
if [ "$RETAINED" -lt 0 ]; then RETAINED=0; fi
echo "retained=$RETAINED keep=$KEEP deleted=$DELETED"
