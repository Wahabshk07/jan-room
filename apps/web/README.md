# web

> Folder guide · Path: `apps/web/`

## Purpose

Next.js App Router app: pages, UI, browser hooks, API helpers and auth BFF routes.

## Files

- `.env.example` — Implementation/configuration; read with its owning feature.
- `Dockerfile` — Implementation/configuration; read with its owning feature.
- `eslint.config.mjs` — Frontend lint rules, including the 300-physical-line source-file limit.
- `next-env.d.ts` — Generated Next.js TypeScript declarations; do not edit manually.
- `next.config.ts` — Next.js application configuration.
- `package.json` — Frontend scripts and dependencies.
- `playwright.config.ts` — Browser E2E test configuration.
- `postcss.config.mjs` — CSS processing configuration.
- `tsconfig.json` — Frontend TypeScript configuration.

## Frontend module-size standard

Every frontend JavaScript/TypeScript source file (`.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`) must contain **300 physical lines or fewer**. ESLint counts blank lines and comments as well as executable code, and reports a violation as an error.

When a file approaches the limit, split it by responsibility rather than moving arbitrary line ranges:

1. Keep the route/page component focused on composition and route-level data loading.
2. Extract independently understandable UI into colocated components.
3. Extract stateful reusable behavior into hooks.
4. Move pure transformations, formatting and validation into utilities.
5. Move shared contracts and local types into dedicated type modules.
6. Keep API access and authorization decisions in the appropriate server/client boundary.

Do not evade the rule with disable comments, ignored paths, generated-looking filenames, or mechanical fragments. Generated build output and `next-env.d.ts` remain excluded.

## Child folders

- [`e2e/`](e2e/README.md)
- [`src/`](src/README.md)

## Marketing CMS, SEO, and PWA

- Marketing routes live under `src/app/(marketing)` and read Sanity via `src/lib/sanity/` (with local fallbacks when project id/dataset are unset).
- Studio: `pnpm --filter @orpheo/studio dev`
- SEO: `src/app/sitemap.ts`, `src/app/robots.ts`, and per-page `generateMetadata` / JSON-LD.
- PWA: `src/app/manifest.ts` plus Serwist (`src/app/sw.ts`); service worker is disabled in development and emitted to `public/sw.js` on production builds.
- Env: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, optional `SANITY_API_READ_TOKEN`.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Run `pnpm --filter @orpheo/web lint`, `pnpm --filter @orpheo/web typecheck`, and relevant Playwright tests.
6. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
