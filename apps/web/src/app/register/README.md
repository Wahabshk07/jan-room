# register

> Folder guide · Path: `apps/web/src/app/register/`

## Purpose

Registration route (the signup experience). The shared authentication form submits registration through the BFF; server-side validation remains authoritative.

## Files

- `page.tsx` — Renders `AuthForm` in register mode.

## Design

Shares the same `AuthLayout` and shadcn-style Button, Input and Label primitives as login. Keep the signup experience visually consistent and shadow-free.

## Safe change workflow

1. Preserve the BFF registration contract and server-side validation.
2. Keep display-name, email and password constraints aligned with API rules.
3. Run web lint, typecheck and relevant authentication Playwright tests.

## Navigation

- [Parent folder guide](../README.md)
