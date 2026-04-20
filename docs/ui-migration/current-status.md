# Current Status

## Current Phase

Migration close-out complete

## Active Surface

Prototype-exact signed-in shell frame with live household footer metadata, prototype-exact Settings route body, prototype-style live-data Inbox and Calendar route bodies, fully branded auth/onboarding, and the branded planning drawer

## Last Completed Iteration

2026-04-20 — Iteration 23: Close-out cleanup and doc finalization

## In-Progress Risks

- `@solenne/ui` now covers the active drawer stack, shared signed-in recipes where still used, and route-level loading state; Inbox and Calendar exact-port route bodies use prototype Tailwind classes directly with live data adapters
- The migration strategy has been corrected to exact React prototype ports with live data adapters; new route work should copy `prototype-2` component structure/classes first, then substitute live TanStack Router and Convex behavior
- The signed-in app shell now matches the prototype frame structure: fixed 240px desktop sidebar, fixed top bar, mobile slide-in sidebar, prototype logo mark, and no mobile bottom nav
- Settings now follows the prototype tabbed page structure and removed the prior migration-specific `PageFrame/PageSplit/SettingsRow` settings composition
- `/dashboard` has been removed from the live route tree; post-auth and root redirects now land on `/inbox`
- Inbox and Calendar now use prototype-style route bodies instead of the migration-created semantic component layers
- Legacy `apps/web/src/components/ui/*` has been deleted after all external consumers moved to `@solenne/ui`
- The stale shadcn scaffold config and Biome exclusion for the deleted app-local wrapper directory have been removed
- Migration-created shared route recipes with no remaining consumers have been removed from `@solenne/ui`
- The migration-scoped Biome check is now green for `apps/web`, `packages/ui`, and `docs/ui-migration`
- Connected-account additions beyond forwarding remain explicitly deferred and are not rendered as extra provider rows until real integrations exist
- The canonical hub now links to both the live migration docs and the immutable original approved plan snapshot, so future sessions need to choose the living docs for status and the snapshot for historical wording
- The Calendar exact-port currently preserves item detail through the shared planning drawer but intentionally removes the migration-only day-detail panel
- The Inbox household rail again owns the live invite send/resend/cancel flow, and overdue/upcoming rows once again render assignee chips like the prototype
- The signed-in shell footer now uses live household name and member-count metadata instead of placeholder copy
- Auth/onboarding exact-port correction remains deferred for now because the current branded auth surface is acceptable

## Next 1–3 Planned Iterations

1. No further migration iterations are required to close the `apps/web` UI migration.
2. Wire deferred additions only when product/backend dependencies exist.
3. Keep `/dashboard` removed unless a new product decision reintroduces a Home surface.
