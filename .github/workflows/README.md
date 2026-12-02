# workflows

> Folder guide · Path: `.github/workflows/`

## Purpose

GitHub Actions workflows: ci.yml validates changes; load-test.yml runs k6. Store credentials in Actions secrets.

## Files

- `ci.yml` — Implementation/configuration; read with its owning feature.
- `load-test.yml` — Implementation/configuration; read with its owning feature.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Parent folder guide](../README.md)
