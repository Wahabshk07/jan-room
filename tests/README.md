# tests

> Folder guide · Path: `tests/`

## Purpose

Repository-level testing/performance tooling not owned by one app.

## Child folders

- [`load/`](load/README.md)

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.
