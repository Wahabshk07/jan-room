# stabilization

> Folder guide · Path: docs/stabilization/

## Purpose

Quality tracking, known bugs and remediation plans. Keep status current.

## Files

- BUG_REGISTER.md — Confirmed and suspected reliability/security risks with verification requirements.
- MASTER_PLAN.md — Detailed stabilization objectives and phase-level exit gates.
- ROADMAP.md — Ordered execution plan, linked GitHub issues and pull-request/CI completion rules.

## Safe change workflow

1. Read this guide and its parent guide.
2. Keep responsibilities in their owning folder; avoid duplicating domain rules.
3. Validate untrusted input and authorize on the server where applicable.
4. Add/update tests for changed behavior.
5. Update this guide and related diagrams when behavior or ownership changes.

## Navigation

- [Production readiness roadmap](ROADMAP.md)
- [Parent folder guide](../README.md)