# components

> Folder guide · Path: `apps/web/src/components/`

## Purpose

Reusable React UI. Keep components focused on presentation and interaction.

## Files

- `auth-form.tsx` — Login and registration form behavior, including BFF submission and session setup.
- `auth-layout.tsx` — Shared editorial layout for login, registration and password recovery pages.
- `auth-provider.tsx` — Client authentication/session context.
- `site-header.tsx` — Main site navigation.
- `youtube-room-player.tsx` — YouTube room playback component.

## Child folders

- [`adsense/`](adsense/README.md)
- [`ui/`](ui/README.md) — Shared shadcn-style primitives.

## Safe change workflow

1. Read this guide and the frontend design principles.
2. Reuse existing UI primitives and design tokens before adding components.
3. Keep auth requests in the BFF and preserve server-side validation.
4. Keep visual surfaces flat: no shadows, glows or decorative gradients.
5. Add/update tests for changed behavior.
6. Update this guide when component ownership or files change.

## Navigation

- [Parent folder guide](../README.md)
