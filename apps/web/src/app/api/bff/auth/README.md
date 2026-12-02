# auth

> Folder guide · Path: `apps/web/src/app/api/bff/auth/`

## Purpose

Same-origin auth handlers proxying to Nest and managing refresh cookies. Preserve origin checks and no-store responses.

## Child folders

- [`forgot-password/`](forgot-password/README.md)
- [`login/`](login/README.md)
- [`logout/`](logout/README.md)
- [`refresh/`](refresh/README.md)
- [`register/`](register/README.md)
- [`reset-password/`](reset-password/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
