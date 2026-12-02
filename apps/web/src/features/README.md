# features

> Folder guide · Path: `apps/web/src/features/`

## Purpose

Feature-oriented frontend modules. Each feature owns its focused UI, hooks, types and behavior instead of growing a single route or shared component into a catch-all.

## Child folders

- [`room-music/`](room-music/README.md)

## Safe change workflow

1. Keep feature-specific code inside its feature.
2. Extract reusable UI into that feature's `components/` folder.
3. Extract stateful behavior into `hooks/`.
4. Keep feature contracts in `types.ts` or a focused types module.
5. Keep every source file at or below 300 physical lines; ESLint enforces this.
6. Add or update tests when behavior changes.
