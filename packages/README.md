# packages

> Folder guide · Path: `packages/`

## Purpose

Reusable workspace packages with explicit ownership boundaries.

## Child folders

- [`contracts/`](contracts/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.
