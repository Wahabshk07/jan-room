# ui

> Folder guide · Path: `apps/web/src/components/ui/`

## Purpose

Small, reusable shadcn-style primitives shared by the web application.

## Files

- `button.tsx` — Accessible button variants and sizes.
- `input.tsx` — Forward-ref input primitive with shared focus and disabled states.
- `label.tsx` — Form label primitive.
- `card.tsx` — Border-based card primitives.

## Design rules

- Use semantic theme tokens, not one-off colors.
- No shadows, drop shadows, glows or shadow utility classes.
- Keep focus-visible and disabled states accessible.
- Keep primitives small and composable; feature-specific behavior belongs in feature components.

## Safe change workflow

1. Check existing consumers before changing primitive APIs.
2. Preserve native HTML attributes and ref forwarding where required.
3. Run web lint, typecheck and relevant browser tests.
4. Update this guide when files or responsibilities change.

## Navigation

- [Parent folder guide](../README.md)
