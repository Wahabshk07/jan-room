# e2e

> Folder guide · Path: `apps/web/e2e/`

## Purpose

Playwright end-to-end tests for authentication, rooms, accessibility, and realtime recovery.

## Files

- `accessibility.spec.ts` — axe WCAG gates and keyboard smoke.
- `auth.spec.ts` — Authentication workflows and duplicate-submit guard.
- `helpers.ts` — Console/pageerror production gates.
- `marketing.spec.ts` — Marketing routes.
- `realtime-recovery.spec.ts` — API process-restart persistence and reconnect storms.
- `rooms.spec.ts` — Room and multi-user workflows.

## Projects

Configured in `playwright.config.ts`:

- `chromium` — Desktop Chrome
- `mobile-chrome` — Pixel 7

Manual accessibility checklist: `docs/operations/frontend-quality.md`.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
