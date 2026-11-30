# Jam Room UX Contract

## Product context
- Audience: People creating and joining shared listening rooms.
- Primary jobs: Discover public rooms, create public/private rooms, accept invitations, manage room settings and membership.
- Business sources: README.md, docs/architecture/overview.md, docs/implementation/phase-3.md.
- Active locale: English; browser locale for dates/times.
- Accessibility target: WCAG 2.2 AA baseline.

## Canonical UI Map
| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
|---|---|---|---|---|
| Navigation | SiteHeader | This contract + route state | Desktop / compact mobile | Keyboard + narrow viewport |
| Form fields | Native labeled controls + jr-input | This contract | Create / edit / auth | Validation + E2E |
| Select/Listbox | Native select | This contract | Capacity / visibility | Keyboard + native popup |
| Search | Rooms page search | This contract | Debounced server search | Clear + stale request cancellation |
| Scrollbar | globals.css | DESIGN.md | Document + nested overflow | Computed style |
| Feedback | Inline status and error regions | This contract | Success / error | Live region + E2E |
| CRUD | Rooms API routes | docs/implementation/phase-3.md | Create / edit / delete | API + browser E2E |

## Behavior contracts
- Public discovery remains unauthenticated. Joining requires authentication and explicit membership creation.
- Private rooms are not advertised as publicly joinable; invitation acceptance remains authenticated.
- Host-only controls remain hidden from non-host members. Backend authorization remains authoritative.
- Create/edit forms preserve values after server errors and prevent duplicate submission.
- Search is debounced, immediately clearable, and stale requests are aborted.
- Pagination resets to page 1 when search changes.
- Room deletion is destructive and must use an app-owned confirmation naming the consequence.
- Invitation tokens are displayed only after creation and never persisted beyond page state.
- Loading, error, empty, and no-results states retain stable geometry.

## Flow ledger
| Operation | Trigger | Pending | Success destination | Failure recovery |
|---|---|---|---|---|
| Discover | Open /rooms | Card placeholders | Room list | Retry without losing search |
| Search | Type / clear | Existing layout retained | Updated results | Keep query and show error |
| Join | Join room | Button busy/disabled | Room detail | Inline error, retry |
| Create | Submit valid form | Fixed-size busy button | New room | Preserve values, inline error |
| Edit | Save settings | Fixed-size busy button | Same room | Preserve values, inline error |
| Delete | Confirm named room | Busy confirmation | Discover rooms | Keep room visible, show error |
| Invite | Create invitation | Busy action | Same room, copy link | Inline error and retry |

## Resilience and accessibility
- Route changes use Next.js links/router; session remains owned by the existing auth provider.
- Network failures preserve search and form values and allow retry.
- UI permission checks never replace server authorization.
- Use semantic links/buttons, associated labels, visible focus, accessible icon-only names, and role=alert for actionable errors.
- Honor reduced motion and keep scrollbars visible and operable.
- No playback controls are presented until the playback phase is implemented.
