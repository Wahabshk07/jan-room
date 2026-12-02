# app

> Folder guide · Path: `apps/web/src/app/`

## Purpose

Next.js App Router pages, layouts, styles and route handlers.

## Files

- `globals.css` — Implementation/configuration; read with its owning feature.
- `layout.tsx` — Implementation/configuration; read with its owning feature.
- `page.tsx` — Next.js page.

## Child folders

- [`ads.txt/`](ads.txt/README.md)
- [`api/`](api/README.md)
- [`forgot-password/`](forgot-password/README.md)
- [`invite/`](invite/README.md)
- [`login/`](login/README.md)
- [`register/`](register/README.md)
- [`reset-password/`](reset-password/README.md)
- [`rooms/`](rooms/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
