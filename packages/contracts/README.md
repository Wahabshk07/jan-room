# contracts

> Folder guide · Path: `packages/contracts/`

## Purpose

Framework-independent TypeScript contracts shared by applications and clients.

## Files

- `package.json` — Implementation/configuration; read with its owning feature.
- `tsconfig.json` — Implementation/configuration; read with its owning feature.

## Child folders

- [`src/`](src/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
