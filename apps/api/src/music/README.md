# music

> Folder guide · Path: `apps/api/src/music/`

## Purpose

Music catalog/provider adapters, uploads/storage, queue/playback orchestration and Socket.IO gateway. Audius is searched first; YouTube is queried only when Audius has no usable results or is unavailable.

## Files

- `external-music.adapters.spec.ts` — Automated tests.
- `external-music.adapters.ts` — Audius primary catalog and YouTube fallback adapters, plus Spotify adapter.
- `music-provider.interface.ts` — Implementation/configuration; read with its owning feature.
- `music-provider.registry.spec.ts` — Automated tests.
- `music-provider.registry.ts` — Implementation/configuration; read with its owning feature.
- `music-storage.service.ts` — Implementation/configuration; read with its owning feature.
- `music.controller.ts` — Implementation/configuration; read with its owning feature.
- `music.gateway.spec.ts` — Automated tests.
- `music.gateway.ts` — Implementation/configuration; read with its owning feature.
- `music.module.ts` — Implementation/configuration; read with its owning feature.
- `music.service.spec.ts` — Automated tests.
- `music.service.ts` — Implementation/configuration; read with its owning feature.
- `royalty-free.adapter.ts` — Implementation/configuration; read with its owning feature.
- `upload.adapter.ts` — Implementation/configuration; read with its owning feature.

## Child folders

- [`dto/`](dto/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
