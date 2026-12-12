# PostgreSQL backups and restore drill

## Scope

Logical dumps of the Compose PostgreSQL database used for local and self-hosted topologies. Managed providers (Railway, RDS, etc.) should keep their native automated backups enabled; these scripts do not replace provider backups.

## Backup

```bash
./scripts/db-backup.sh
```

Writes `.data/backups/orpheo-<utc>.sql.gz`. Override destination with `BACKUP_DIR`. Fail closed if the dump is empty.

Suggested retention for self-hosted Compose: keep the last 7 daily dumps (`BACKUP_KEEP=7`). Prune with:

```bash
./scripts/db-backup-retain.sh
```

Example daily cron (host that runs Docker Compose):

```cron
15 2 * * * cd /path/to/orpheo && ./scripts/db-backup.sh && ./scripts/db-backup-retain.sh >> /var/log/orpheo-backup.log 2>&1
```

## Restore drill (isolated database)

```bash
./scripts/db-backup.sh
./scripts/db-restore-drill.sh
```

Creates `orpheo_restore_drill`, restores into it, and leaves the primary `orpheo` database untouched. Record:

| Measurement | Meaning |
| --- | --- |
| RPO | Age of the backup file used (time since dump) |
| RTO | `duration_seconds` printed by the restore drill |

Do not point the running API at `orpheo_restore_drill`. Drop the drill database when finished if disk is constrained:

```bash
docker exec -e PGPASSWORD=local_dev_password orpheo-postgres \
  psql -U orpheo_admin -d postgres -c 'DROP DATABASE IF EXISTS orpheo_restore_drill;'
```

## Production expectations

- Prefer managed automated backups with point-in-time recovery when available.
- Run a restore drill against an isolated environment before every production release candidate.
- Store backup files off the API host when self-hosting.
- Never commit dumps; `.data/` is gitignored.
