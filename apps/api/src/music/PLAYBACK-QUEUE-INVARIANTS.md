# Playback and queue consistency invariants

## Per-room serialization

All writes that can change playback or queue ordering acquire a PostgreSQL row lock on the parent `rooms` row inside a serializable transaction. The room row exists before the first playback-state row, so this also serializes initial playback creation. Serializable transactions retry Prisma serialization/unique conflicts a bounded number of times; other errors are surfaced.

## Playback commands

- Every command supplies the last observed `expectedVersion`.
- The version check and state transition happen under the same room lock and transaction.
- A successful command increments the persisted version once. A stale command conflicts and must refresh from the authoritative snapshot.
- Concurrent `NEXT` or duplicate ended notifications therefore have one winner; subsequent reports carrying the old version cannot skip another track.
- Queue score descending, then queue position ascending, then track ID ascending is the deterministic selection order.

## Queue mutations

- Add, remove, reorder, and vote writes serialize on the same room lock.
- Queue insertion enforces the 100-item cap while holding the lock and chooses the next position from the locked snapshot.
- Removal rechecks membership/ownership inside the transaction and compacts positions without violating the unique (room, position) index.
- Removing the currently playing queue entry does not interrupt the active playback state. The selected track remains current until an explicit host `NEXT`, `STOP`, or `PLAY` transition.
- Votes are one row per (queue item, user); an upsert replaces that user's vote rather than creating duplicates.
- Queue presentation ties are broken by stable item ID after score and position.

## Clients

The server snapshot is authoritative. Clients reject older playback versions, and asynchronous media fetch/play operations are invalidated when a newer snapshot arrives. Ended events carry the observed version, making delayed or duplicate events harmless.
