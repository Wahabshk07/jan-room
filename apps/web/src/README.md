# src

> Folder guide · Path: `apps/web/src/`

## Purpose

Web source root: app routes/handlers, shared components, hooks, feature modules and helper libraries.

## Child folders

- [`app/`](app/README.md)
- [`components/`](components/README.md)
- [`features/`](features/README.md)
- [`hooks/`](hooks/README.md)
- [`lib/`](lib/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Put domain-specific UI and orchestration in `features/<feature-name>/`.
4. Validate untrusted input and authorize on the server where applicable.
5. Add/update tests for changed behavior.
6. Keep frontend source files at or below 300 physical lines; ESLint enforces the limit.
7. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
