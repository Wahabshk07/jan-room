# forgot-password

> Folder guide · Path: `apps/web/src/app/forgot-password/`

## Purpose

Password recovery request page. Submit through the BFF and preserve the generic success response so the UI does not reveal whether an account exists.

## Files

- `page.tsx` — Recovery email form and success/error states.

## Design

Uses the same AuthLayout and shadcn-style Button, Input and Label primitives as login and signup. Do not introduce shadows or glow effects.

## Safe change workflow

1. Preserve the `/api/bff/auth/forgot-password` contract.
2. Keep success copy generic and accessible status/error announcements.
3. Run web lint, typecheck and relevant password-recovery tests.

## Navigation

- [Parent folder guide](../README.md)
