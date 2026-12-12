# Frontend production quality (#45)

## Automated gates

- Playwright projects: `chromium` (desktop) and `mobile-chrome` (Pixel 7).
- `e2e/accessibility.spec.ts` runs axe WCAG 2 A/AA and fails on serious/critical findings for auth + rooms.
- Auth and accessibility specs attach console/`pageerror` collectors via `e2e/helpers.ts`.
- Existing room, invite, upload, and realtime recovery specs cover critical listening journeys.

## Manual checks automation cannot fully prove

Run on desktop and a phone-sized viewport after each release candidate:

1. Keyboard-only: login → rooms → open a room → music → tab through queue/chat controls; focus remains visible.
2. Delete-room dialog: focus moves into the dialog and returns after cancel.
3. Reduced motion: OS “reduce motion” on; meter/animations should not thrash.
4. Contrast: primary buttons and destructive alerts readable in light and dark themes.
5. Offline: disconnect network on a music page; reconnect; room state returns without unexpected logout.

## UX consistency landed with #45

- Auth forms ignore duplicate submits while in flight.
- Room details show loading skeleton and **Try again** on load failure.
- Music page shows connecting status, live errors with **Retry connection**, and chat send guards.
- Drop shadows removed from shared `.jr-*` surfaces and the delete dialog.
- Light-theme `--brand-indigo` / `--destructive` tokens darkened just enough for WCAG AA contrast on primary buttons and tinted error alerts.
