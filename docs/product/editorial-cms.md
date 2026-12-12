# Editorial CMS workflow (Sanity)

## Surfaces

| Surface | Role |
| --- | --- |
| `apps/studio` | Operators create/edit pages, posts, site settings |
| `apps/web` `/blog` | Public discovery publication |
| Marketing pages | Sanity-driven about/features/privacy/terms/home |

Studio is operator-only. Do not expose it on the public internet without edge auth.

## Publish a feature (minimum path)

1. Open Sanity Studio with project/dataset env vars set.
2. Create **Blog post**: title, slug, excerpt, cover image, body, `publishedAt`.
3. Set **Content pillar** to one of the six pillars in [content-engine.md](./content-engine.md).
4. If the post mentions paid placement, set **Paid disclosure** and put a clear disclosure sentence near the top of the body.
5. Publish. Confirm `/blog` and `/blog/[slug]` render on web (fallback content is fine when Sanity is empty — never invent artists).

## Corrections

1. Edit the post in Studio; keep the same slug unless SEO requires a redirect plan.
2. Add a one-line correction note at the top of the body when facts change after publication.
3. Republish. Note the change in the monthly content log.

## Takedown

1. Unpublish (or delete) the Sanity document immediately when rights are unclear or an artist withdraws consent.
2. Record reason, requester, and timestamp in the private editorial log (not in git).
3. Remove or replace cover assets that are no longer licensed.

## Independence

Editorial recommendations are independent of Artist Fund or paid campaigns. Paid work must use the disclosure field and never alter listening-player UX.
