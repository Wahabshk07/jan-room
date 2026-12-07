# login

> Folder guide · Path: `apps/web/src/app/login/`

## Purpose

Login route. The shared authentication form owns validation and submits credentials through the Next.js BFF. Session setup remains in the existing auth provider.

## Files

- `page.tsx` — Renders `AuthForm` in login mode.

## Design

Uses the shared `AuthLayout` and shadcn-style Button, Input and Label primitives. Follow [frontend design principles](../../../../../../docs/FRONTEND_DESIGN_PRINCIPLES.md); do not add shadows or glow effects.

## Safe change workflow

1. Preserve the BFF endpoint, session setup and safe `next` redirect behavior.
2. Keep labels, autocomplete attributes, focus states and keyboard behavior accessible.
3. Run web lint, typecheck and relevant authentication Playwright tests.

## Navigation

- [Parent folder guide](../README.md)
