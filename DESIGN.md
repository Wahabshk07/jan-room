---
version: alpha
name: "Jam Room"
description: "A synchronized listening space with the tactile character of a late-night independent radio booth."
colors:
  background: "#090B0D"
  surface: "#111518"
  surfaceRaised: "#171D20"
  primary: "#FF7447"
  primaryBright: "#FF926D"
  text: "#F2F4EF"
  muted: "#929D9B"
  line: "#30383A"
  signal: "#D7F36A"
  info: "#8FB8FF"
typography:
  sans:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
  display:
    fontFamily: "Georgia, Times New Roman, serif"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
rounded:
  sm: "0.625rem"
  md: "0.75rem"
  lg: "1.125rem"
  xl: "1.625rem"
spacing:
  page-max: "87.5rem"
  header-height: "4.75rem"
components:
  button: {}
  card: {}
  input: {}
  navigation: {}
---
# Jam Room Design System

## Overview
### Creative North Star
An independent radio booth after midnight: dark hardware, warm signal lamps, printed session labels, tactile controls, and album artwork treated as the center of gravity. This should feel curated by a music editor, not assembled from SaaS dashboard parts.
### Product context and register
- Audience: People hosting and joining synchronized listening sessions.
- Primary job: Discover public rooms, create private or public rooms, and manage invitations.
- Locale: English UI; browser locale for dates and times.
- Register: Hybrid. Landing is expressive; discovery, forms, and room management prioritize familiarity.
- Signature: Restrained signal-lamp lime beside persimmon live signal and oversized editorial serif.
- Restraint: Artwork and waveform carry expression; navigation, forms, and data remain quiet.
- Anti-references: Generic purple-gradient dashboards, glass everywhere, fake playback controls, and motion without product state.
- Token ownership: This file owns visual intent. Runtime variables live in apps/web/src/app/globals.css as --jr-* tokens; Tailwind utilities are a gradual migration surface.

## Colors
Near-black green charcoal background, tonal panels, thin neutral borders. Persimmon is reserved for primary actions and live signal. Lime communicates live/healthy state; blue is informational. Muted text never carries essential instructions alone.
## Typography
Inter/system sans for controls and body. Georgia is used sparingly for editorial display headings and room artwork initials. Use tabular numerals for counts and timestamps.
## Layout
Centered 1400px canvas. Generous editorial margins on the landing page and responsive card grid for discovery. Forms remain single-column and readable. Mobile navigation keeps account actions available.
## Elevation & Depth
Prefer tonal contrast, one-pixel borders, and restrained ambient light. Reserve blur for the sticky header and one hero halo. Avoid shadows on ordinary cards.
## Shapes
Cards use 12–18px radii; inputs and buttons use 10–12px radii. Avoid excessive pills except for encoded status labels.
## Components
### Foundational visual states
Buttons expose hover, focus-visible, pressed, disabled, and busy states. Inputs use visible labels and clear focus rings. Loading reserves final geometry.
### Buttons and actions
Primary actions use persimmon; secondary actions use quiet bordered surfaces. Destructive actions remain visually separate.
### Navigation and data display
Navigation is a translucent listening console. Room cards prioritize name, access type, host, and member capacity. Do not imply playback capability before implementation.
### Forms and overlays
Use explicit labels, native select where platform popup behavior is acceptable, inline server errors, and preserved values after failure.
### Iconography
Use lucide-react with consistent 14–18px stroke icons. Icon-only controls require accessible names.
### Motion
Short state transitions and a subtle illustrative waveform on the landing page. Respect reduced motion. Do not animate routine data changes.
### Content and data visualization
Warm, editorial, direct language: “Join room”, “Create a room”, “Invitation link”. Important actions stay literal.
## Do's and Don'ts
- Do let room identity and music culture lead the landing page.
- Do keep create, edit, and join behavior predictable.
- Don't imply synchronized playback is operational until Phase 4.
- Don't use gradients as the only source of hierarchy or status.
