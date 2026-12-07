# Jam Room frontend design principles

## Purpose
This document is the visual source of truth for the Jam Room web application. It keeps the product distinctive, usable and artist-first as humans and AI tools contribute to the frontend.

## Design character
Jam Room should feel like an independent music platform with the clarity of a well-made editorial product. Put music, artists, rooms and people first.

- **Artist-first:** artwork and artist identity are content, not decoration.
- **Editorial:** confident type scale, deliberate alignment and clear hierarchy.
- **Functional:** controls are obvious and feedback is immediate.
- **Calm:** limited visual effects, restrained color and purposeful whitespace.
- **Human:** copy is specific, direct and natural rather than generic marketing language.

## Hard rules
1. **No drop shadows anywhere in the frontend.** Do not use CSS box-shadow, filter: drop-shadow(), Tailwind shadow utilities, text shadows, glow effects or shadow-like gradients.
2. Do not use glassmorphism, blurred floating cards, neon glows, gradient blobs or decorative background shapes.
3. Do not build every section as a rounded card. Use page layout, typography, spacing and simple dividers.
4. Do not add decorative metrics, fake activity, fabricated artists, fake tracks, fake reviews or placeholder testimonials.
5. Do not use gradients to make an otherwise empty design look finished.
6. Do not add icons unless they communicate an action, state or recognizable concept.
7. Do not turn every label into a pill or badge.
8. Do not overuse centered layouts. Align content according to its purpose and scan path.
9. Do not use animation that distracts from listening or navigation.
10. Do not introduce new colors, fonts, radii or component styles when an existing token or component already solves the problem.

## Existing product tokens
Use the tokens already defined in apps/web/src/app/globals.css.

| Token | Value | Intended use |
|---|---|---|
| Deep charcoal | #111827 | Primary dark text and dark theme base |
| White | #FFFFFF | Main light surface |
| Soft gray | #F3F4F6 | Quiet secondary surfaces |
| Indigo | #6366F1 | Primary action and active state |
| Soft indigo | #818CF8 | Dark-theme accent |
| Muted emerald | #10B981 | Success/status only |

Keep the established 70/20/10 balance: mostly white/soft gray, charcoal for structure, indigo for focused actions. Emerald is reserved for meaningful status. Dark theme must use the existing semantic variables.

## Layout and hierarchy
- Start with the user's task or music content, not a decorative hero.
- Use a consistent content width and clear spacing scale.
- Prefer open layouts and simple section boundaries over nested containers.
- Use borders sparingly: a subtle 1px divider is usually enough.
- Keep controls near the content they affect.
- Make the primary action clear without making every button visually loud.
- Design mobile navigation and player controls as first-class layouts.

## Typography and content
- Use the existing font stack and established display treatment.
- Use size, weight, line length and whitespace to establish hierarchy.
- Avoid oversized headings on routine application screens.
- Write concise, specific labels and helpful empty/error states.
- Never use filler copy such as generic “Unlock your potential” or “Your journey starts here”.

## Surfaces and components
- Flat surfaces only; no shadows or glow.
- Use background contrast and borders to separate panels.
- Keep corner radii consistent with existing tokens; avoid rounding every nested element.
- Use cards only when content is a genuinely distinct unit (for example, an artist or room result).
- Artwork should retain its natural visual importance and aspect ratio.
- Buttons, inputs and menus should prioritize clarity, predictable states and accessible hit targets.

## Images and artwork
- Prefer real artist, track and room artwork supplied by the product.
- Do not use generic AI-looking gradients or random stock imagery as substitutes for music content.
- Crop consistently and preserve subject focus.
- Provide meaningful alt text for informative images and empty alt text for decorative images.

## Motion and interaction
- Motion should explain a state change or support playback feedback.
- Avoid parallax, floating ornaments, pulsing glows and unnecessary entrance animations.
- Respect prefers-reduced-motion.
- Always provide hover, focus-visible, active, disabled, loading, empty and error states where applicable.

## Review checklist
- [ ] The page looks like a music product, not a generic AI/SaaS template.
- [ ] There are no drop shadows, text shadows, glow effects or shadow utility classes.
- [ ] Existing tokens and components are reused.
- [ ] No fake content, metrics or decorative filler was introduced.
- [ ] Hierarchy comes from typography, spacing and restrained borders.
- [ ] Mobile and desktop layouts both feel intentional.
- [ ] Keyboard navigation, focus visibility and contrast remain accessible.
- [ ] Relevant lint, typecheck and browser tests pass.
