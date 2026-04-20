# Web UI Migration

This directory is the canonical home for the `apps/web` UI migration from the current signed-in app UI to the `prototype-2` design system.

## Purpose

- Persist the approved migration plan in-repo
- Track progress across multiple implementation iterations
- Keep parity, additions, and deprecation state visible
- Give future engineers and agents a single place to resume work

## Locked Decisions

- Scope: `apps/web` only
- Design authority: `prototype-2`
- Runtime authority: live `apps/web` + Convex behavior
- Typography: `Fraunces` for display, `DM Sans` for body/UI
- Route IA: `/inbox` is the signed-in landing route and operational inbox; `/calendar` and `/settings` remain sibling shell routes
- Dashboard route: `/dashboard` has been removed by product decision after the original plan snapshot
- Item model: keep existing backend `type` + `actionability`
- Dark mode: token-ready only, not part of this migration

## Phase Order

1. Foundation
2. Shell
3. Settings
4. Auth and onboarding
5. Calendar
6. Inbox
7. Dashboard removal and route exactness correction

## Working Rules

- No backward-compatibility work is required for old UI semantics
- The prototype is not just inspiration: port `prototype-2` React component structure and Tailwind classes as literally as possible, then adapt only the data/router/event wiring needed for live behavior
- No prototype-only no-op controls may ship
- Every implementation iteration must update:
  - `current-status.md`
  - `iteration-log.md`
  - any changed ledger rows
- A phase is not complete until both are true:
  - the replacement is live in code
  - the deprecated code is marked removed in `deprecation-ledger.md`

## Documents

- [current-status.md](./current-status.md): live migration snapshot
- [iteration-log.md](./iteration-log.md): append-only work log
- [iteration-template.md](./iteration-template.md): template for future iterations
- [original-plan.md](./original-plan.md): immutable snapshot of the full originally approved migration plan text
- [parity-ledger.md](./parity-ledger.md): feature parity mapping
- [additions-ledger.md](./additions-ledger.md): prototype-only additions and their status
- [deprecation-ledger.md](./deprecation-ledger.md): deprecated frontend code removal tracker

## Close-Out Status

Latest completed slice:

- foundation bootstrap complete
- signed-in shell cut over to the new chrome
- `/dashboard` has been removed
- `/inbox` now serves the operational inbox and signed-in landing route
- settings now runs on branded `@solenne/ui` primitives and recipes, including the first Radix-backed controls
- sign-in, sign-up, and the create/join onboarding flow now run on branded `@solenne/ui` primitives
- the forwarding-filter onboarding screen is now on `@solenne/ui`, closing the auth/onboarding phase
- the calendar route shell and header are now on the branded system, starting Phase E
- the shared planning drawer now runs on branded `@solenne/ui` primitives, and the legacy app-local sheet wrapper has been deleted
- operational inbox leaf surfaces now use branded primitives and Lucide icons, and Material Symbols has been removed from `apps/web/src`
- the full calendar route now uses branded semantic body components, closing Phase E
- the operational inbox household and review scaffolding now use branded chips, section headers, and buttons instead of hardcoded local styling
- operational inbox item and review surfaces now share one item-visual map instead of parallel local implementations
- operational inbox section intros now use descriptive `SectionHeader` support
- legacy `apps/web/src/components/ui/*` wrappers have been deleted after the active migrated surfaces moved to `@solenne/ui`, closing Phase F
- stale shadcn scaffold config and the Biome exclusion for the deleted wrapper directory have been removed
- route-level loading screens now render through the shared `LoadingState` recipe, closing the remaining loading/error/suspense parity row
- the signed-in shell frame has been corrected back to the prototype layout, including the fixed sidebar/top bar, mobile drawer, logo mark, and removal of the divergent mobile bottom nav
- the Settings route now follows the prototype tabbed page structure with live Convex-backed account, connected account, household, and disabled notification sections
- the operational inbox and calendar routes have been corrected back to prototype-style route bodies with live Convex data adapters
- migration-created dashboard, inbox-list, and calendar semantic component wrappers have been removed
- migration-only shared route recipes that lost their final consumers (`ItemCard`, `PageFrame`, `PageSplit`, `SectionStack`, `SettingsRow`) have been removed from `@solenne/ui`
- the onboarding flow switcher now uses native radio inputs, closing the remaining scoped Biome a11y warning
- migration-scoped Biome validation is now green for `apps/web`, `packages/ui`, and `docs/ui-migration`

Migration close-out result:

- The migration can now be treated as closed.
- Deferred additions in `additions-ledger.md` remain separate product/backend work, not migration blockers.
- Keep `/dashboard` removed unless a new product decision reintroduces a Home surface.
