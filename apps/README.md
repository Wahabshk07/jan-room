# apps

> Folder guide · Path: `apps/`

## Purpose

Deployable workspace applications: api owns backend/realtime; web owns browser UI and authentication BFF.

## Child folders

- [`api/`](api/README.md)
- [`web/`](web/README.md)
- [`studio/`](studio/README.md) — Sanity Studio for marketing/blog content

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.
