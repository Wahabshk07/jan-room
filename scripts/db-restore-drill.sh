#!/usr/bin/env bash
# Restore a gzipped pg_dump into an isolated database on the Compose Postgres.
# Usage: ./scripts/db-restore-drill.sh [.data/backups/orpheo-....sql.gz]
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CONTAINER="${POSTGRES_CONTAINER:-orpheo-postgres}"
DB_USER="${POSTGRES_USER:-orpheo_admin}"
PRIMARY_DB="${POSTGRES_DB:-orpheo}"
RESTORE_DB="${RESTORE_DB:-orpheo_restore_drill}"
BACKUP_FILE="${1:-}"

if [ -z "$BACKUP_FILE" ]; then
  BACKUP_FILE="$(ls -1t "$ROOT_DIR"/.data/backups/orpheo-*.sql.gz 2>/dev/null | head -1 || true)"
fi
if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
  echo "No backup file found. Run ./scripts/db-backup.sh first." >&2
  exit 1
fi
if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER"; then
  echo "PostgreSQL container '$CONTAINER' is not running" >&2
  exit 1
fi

START_EPOCH="$(date +%s)"
docker exec -e PGPASSWORD="${POSTGRES_PASSWORD:-local_dev_password}" "$CONTAINER" \
  psql -U "$DB_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$RESTORE_DB' AND pid <> pg_backend_pid();" \
  -c "DROP DATABASE IF EXISTS $RESTORE_DB;" \
  -c "CREATE DATABASE $RESTORE_DB OWNER $DB_USER;"

gunzip -c "$BACKUP_FILE" | docker exec -i "$CONTAINER" \
  psql -U "$DB_USER" -d "$RESTORE_DB" -v ON_ERROR_STOP=1 >/dev/null

TABLES="$(docker exec "$CONTAINER" psql -U "$DB_USER" -d "$RESTORE_DB" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';")"
END_EPOCH="$(date +%s)"
DURATION_S="$((END_EPOCH - START_EPOCH))"

echo "backup=$BACKUP_FILE"
echo "restore_db=$RESTORE_DB"
echo "public_tables=$TABLES"
echo "duration_seconds=$DURATION_S"
echo "primary_db_untouched=$PRIMARY_DB"
if [ "$TABLES" -lt 1 ]; then
  echo "Restore drill failed: no public tables in $RESTORE_DB" >&2
  exit 1
fi
