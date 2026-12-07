# Jam Room — AI contribution rules

These instructions apply to the entire repository. Read the closest folder README and relevant architecture/design docs before changing code.

## Product and design intent
- Jam Room is an artist-first collaborative music product, not a generic SaaS dashboard or AI-generated template.
- Design for real listening behavior: clear hierarchy, fast scanning, strong content, useful controls and calm states.
- Follow [Frontend design principles](docs/FRONTEND_DESIGN_PRINCIPLES.md) for every frontend change.
- **Do not use drop shadows.** No box-shadow, drop-shadow(), glow, or shadow utility classes in frontend UI. Use spacing, typography, background contrast and restrained borders for hierarchy.
- Preserve the existing design tokens in apps/web/src/app/globals.css. Do not invent new palettes, gradients, radii or typography systems without a documented reason.
- Avoid generic AI design patterns: gradient blobs, glassmorphism, glowing cards, excessive rounded cards, decorative dashboard metrics, oversized empty hero sections, random icon decoration and repeated pill badges.
- Prefer real product content, real artwork and purposeful empty states over decorative filler. Never invent artists, tracks, activity, metrics or testimonials.

## Implementation standards
- Inspect existing components and patterns before creating new ones. Reuse existing shadcn/ui primitives and project components.
- Keep components small and single-purpose; frontend source files must stay at or below 300 physical lines.
- Use semantic HTML, accessible labels, keyboard support, visible focus states and reduced-motion support.
- Use design tokens; do not hardcode one-off colors or styling values.
- Keep responsive layouts intentional at mobile, tablet and desktop sizes.
- Do not add dependencies for styling or visual effects without a clear need.
- Do not rewrite unrelated areas or change API, playback, authentication or deployment behavior during visual work.

## Before finishing
- Review the actual rendered page at mobile and desktop sizes when browser testing is available.
- Check contrast, focus, hover, loading, empty, error and disabled states.
- Search changed frontend files for box-shadow, drop-shadow, shadow utilities and glow effects; remove them.
- Run relevant web lint, typecheck and Playwright tests.
- Update the owning folder README when folder responsibilities or files change.
