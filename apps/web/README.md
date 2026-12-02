# web

> Folder guide · Path: `apps/web/`

## Purpose

Next.js App Router app: pages, UI, browser hooks, API helpers and auth BFF routes.

## Files

- `.env.example` — Implementation/configuration; read with its owning feature.
- `Dockerfile` — Implementation/configuration; read with its owning feature.
- `eslint.config.mjs` — Implementation/configuration; read with its owning feature.
- `next-env.d.ts` — Implementation/configuration; read with its owning feature.
- `next.config.ts` — Implementation/configuration; read with its owning feature.
- `package.json` — Implementation/configuration; read with its owning feature.
- `playwright.config.ts` — Implementation/configuration; read with its owning feature.
- `postcss.config.mjs` — Implementation/configuration; read with its owning feature.
- `tsconfig.json` — Implementation/configuration; read with its owning feature.

## Child folders

- [`e2e/`](e2e/README.md)
- [`src/`](src/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
