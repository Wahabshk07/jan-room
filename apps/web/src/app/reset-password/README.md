# reset-password

> Folder guide · Path: `apps/web/src/app/reset-password/`

## Purpose

Password reset page. Read the reset token from the URL and submit the token plus new password through the BFF.

## Files

- `page.tsx` — Token-aware password form with validation and loading/error states.

## Design

Shares AuthLayout and shadcn-style Button, Input and Label primitives with the other authentication routes. Keep the page shadow-free.

## Safe change workflow

1. Preserve the reset token and `/api/bff/auth/reset-password` contract.
2. Keep password confirmation validation and expired/missing-token feedback.
3. Run web lint, typecheck and relevant password-recovery tests.

## Navigation

- [Parent folder guide](../README.md)
