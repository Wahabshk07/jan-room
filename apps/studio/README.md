# apps/studio

Sanity Studio for Orpheo marketing content (pages, blog posts, site settings).

## Run

```bash
# From repo root — set project id/dataset first
pnpm --filter @orpheo/studio dev
```

Env: `SANITY_STUDIO_PROJECT_ID` / `SANITY_STUDIO_DATASET` (or the matching `NEXT_PUBLIC_SANITY_*` values used by web).

Blog posts support `contentPillar` and `paidDisclosure` for the content engine (#57). Operator workflow: `docs/product/editorial-cms.md`.
