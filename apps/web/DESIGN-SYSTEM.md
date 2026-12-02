# Jan Room frontend design system

## Design principles

- Use semantic theme tokens from `src/app/globals.css`; avoid hard-coded color utilities and hex/RGB/HSL values in React components.
- Neutral surfaces dominate, charcoal provides structure, indigo is the primary action color, and emerald is reserved for success/online states.
- Build mobile-first and preserve keyboard access, visible focus, labels, and reduced-motion preferences.
- Keep feature behavior in feature modules and reusable presentation primitives in `components/ui`.

## Brand palette

| Brand token | Value | Usage |
| --- | --- | --- |
| Deep Charcoal | `#111827` | Main foreground and dark surfaces |
| Clean White | `#FFFFFF` | Light background and cards |
| Soft Gray | `#F3F4F6` | Secondary and muted surfaces |
| Indigo | `#6366F1` | Primary actions and active states |
| Soft Indigo | `#818CF8` | Hover and dark-mode primary |
| Muted Emerald | `#10B981` | Success and online states |

## Semantic utilities

Prefer `bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `bg-primary`, `text-primary-foreground`, `bg-secondary`, `text-muted-foreground`, `border-border`, `ring-ring`, `bg-accent`, `bg-success`, and `text-destructive`.

Add new semantic values to both `:root` and `.dark` and expose them through `@theme inline`. Do not introduce one-off colors in feature components.

## Theme behavior

Light mode is the default when no preference exists. The theme provider respects the saved `jan-room-theme` preference, otherwise follows the operating-system preference. The header toggle changes the root `.dark` class and persists the selection. Theme state is shared through `useTheme`.

## Reusable UI primitives

The repository includes lightweight, semantic shadcn-compatible primitives under `src/components/ui`:
- `Button`: default, secondary, outline, ghost, destructive variants and responsive sizes.
- `Card`: header, title, description, content, and footer composition.
- `Input`, `Label`, `Badge`, and `Separator`.

These primitives use CSS variables and Tailwind semantic utilities, with no extra runtime dependencies. `components.json` configures the official shadcn CLI (New York style, Tailwind CSS v4, Lucide icons). For richer accessible interactions, add upstream shadcn registry components with the CLI when a feature needs them, rather than installing the whole catalog up front.

Run from `apps/web`:

```bash
pnpm dlx shadcn@latest add dialog alert-dialog dropdown-menu sheet tabs tooltip popover command select checkbox radio-group switch slider avatar skeleton
```

Review generated source and keep the frontend 300-line file limit. The shadcn/ui library and CLI are free and open source.

## Responsive and accessibility conventions

- Prefer `grid-cols-1` and stacked controls by default; introduce multi-column layouts at `sm`, `md`, or `lg` breakpoints.
- Use `Sheet` for mobile navigation and side panels; use `Dialog` for focused modal tasks.
- Use visible labels, descriptive accessible names, keyboard-operable controls, and focus rings.
- Respect `prefers-reduced-motion`; do not rely on color alone to communicate state.

## Migration status

The shared shell, home page, authentication surfaces, room discovery/details/create pages, and core music panels now use semantic theme tokens. Continue migrating any remaining legacy color utilities as part of feature work; do not introduce new direct color values.
