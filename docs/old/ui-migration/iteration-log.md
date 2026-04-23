# Iteration Log

## 2026-04-20 — Iteration 1: Foundation Bootstrap

### Objective

- Establish the in-repo migration system and land the first usable `@solenne/ui` package so future iterations build on a real foundation instead of a plan alone

### Completed Work

- Created `docs/ui-migration/` as the canonical migration workspace
- Added the migration hub, live status snapshot, iteration template, parity ledger, additions ledger, and deprecation ledger
- Added the first version of `@solenne/ui` with:
  - shared tokens
  - shared package styles
  - direct-build primitives
  - initial recipes
- Replaced the ad hoc PostHog-only flag helper with a typed migration flag registry
- Added a dev-only `/design` route to exercise the new package inside `apps/web`
- Updated `apps/web/AGENTS.md` and `docs/AGENTS.md` to reflect the migration and the move away from shadcn

### Deprecated Code Removed

- None in this bootstrap iteration

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the new `/design` route and the shared token/style wiring
- No dedicated visual regression or accessibility automation landed yet in this iteration

### Blockers

- Complex Radix-backed primitives are not landed yet
- Legacy `apps/web/src/components/ui/*` consumers are still active and need phased migration

### Next Iteration Target

- Start consuming `@solenne/ui` in real route surfaces, beginning with shared shell and low-risk settings patterns

## 2026-04-20 — Iteration 2: Shell and Route IA Cutover

### Objective

- Replace the signed-in shell with the prototype-style chrome, split `/dashboard` and `/inbox` into their final semantics, and make the repo logs reflect the cutover

### Completed Work

- Rebuilt the signed-in shell around the new design language:
  - new sidebar
  - new mobile top bar
  - new bottom nav
  - Lucide-based shell navigation instead of Material Symbols
- Added shared shell navigation metadata so desktop and mobile nav stay aligned
- Introduced `/inbox` as the operational inbox route and moved the old dashboard workflow there
- Replaced `/dashboard` with a new data-backed Home surface using live household, inbox, items, and forwarding queries
- Updated the web font imports so the live app actually loads `Fraunces + DM Sans`
- Added route smoke coverage for the new signed-in IA (`/dashboard` and `/inbox`)

### Deprecated Code Removed

- Removed the old shell chrome semantics:
  - `Inbox / Calendar / Settings` nav model on the main shell
  - Material Symbols usage inside shell navigation
  - old `/dashboard` = inbox route meaning
- Removed the old Inter/Noto Serif web font imports from `apps/web/index.html`

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of desktop sidebar, mobile top bar, and mobile bottom nav states
- Manual review of the new Home page hierarchy and route-level navigation exposure for `Home / Inbox / Calendar / Settings`

### Blockers

- Remaining route surfaces still render legacy presentation inside the new shell
- The Home page still needs its final aggregate Convex query and richer view-model shaping
- Material Symbols remain in older inbox and dashboard leaf components

### Next Iteration Target

- Port Settings into the branded system and remove the first batch of superseded settings-specific UI wrappers

## 2026-04-20 — Iteration 3: Settings Conversion To `@solenne/ui`

### Objective

- Convert the live settings surface onto the branded component package, land the first Radix-backed primitives in `@solenne/ui`, and remove legacy UI imports from active settings code

### Completed Work

- Added branded Radix-backed `Select` and `AlertDialog` primitives to `@solenne/ui`
- Added a reusable `SettingsRow` recipe to normalize icon + title + description + action layouts
- Moved active settings code off legacy `@/components/ui` imports for:
  - `Button`
  - `Input`
  - `Label`
  - `Select`
  - `AlertDialog`
- Rebuilt the settings route layout with:
  - branded page header
  - section anchor chips
  - branded cards
  - a supporting operations sidebar panel
- Re-skinned live profile, household, forwarding, connected accounts, sign out, and account deletion flows inside the new settings layout
- Preserved the “open forwarding setup from settings” behavior and kept richer connected-account providers as explicit non-clickable additions instead of inert controls

### Deprecated Code Removed

- Removed legacy `@/components/ui/{button,input,label,select,alert-dialog}` imports from active settings code
- Removed settings-surface emoji affordances in favor of Lucide-backed branded rows

### Tests Run

- `pnpm install`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the new settings page layout, section anchors, and account deletion dialog flow
- Manual review of the forwarding row actions and status presentation in the new branded settings card system

### Blockers

- Legacy `apps/web/src/components/ui/*` still remains for non-settings consumers
- Pending invites still render through the older dashboard list component and need a future branded replacement
- Connected-account provider additions remain deferred until real integrations exist

### Next Iteration Target

- Re-skin auth and onboarding around `@solenne/ui`, preserving invite redirects and forwarding-filter behavior

## 2026-04-20 — Iteration 4: Auth And Create/Join Onboarding Conversion

### Objective

- Move authentication and the create/join onboarding flow onto `@solenne/ui` while preserving invite-aware redirects and onboarding route semantics

### Completed Work

- Moved active auth form components off legacy `@/components/ui` imports
- Rebuilt sign-in and sign-up presentation around branded `@solenne/ui` cards, badges, fields, and buttons
- Rebuilt the create/join onboarding page layout with branded hero copy and a branded step container
- Replaced the onboarding toggle-group dependency with an explicit accessible radio-style tab switcher
- Moved create-household, join-household, and invite preview presentation onto `@solenne/ui`
- Preserved invite redirect state, join-household behavior, and the current post-auth destinations

### Deprecated Code Removed

- Removed legacy `@/components/ui/{button,input,label}` imports from active auth and create/join onboarding code
- Removed the onboarding chooser’s dependency on the legacy app-local toggle-group wrapper

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of sign-in, sign-up, and create/join onboarding layout changes
- Manual review of the onboarding tab switcher’s radio semantics to preserve keyboard and screen-reader discoverability

### Blockers

- `ForwardingFilterOnboardingStep` is still using legacy app-local card/button/badge presentation
- The broader auth/onboarding phase cannot be marked complete until that forwarding setup screen moves onto `@solenne/ui`

### Next Iteration Target

- Finish the forwarding-filter onboarding screen and fully close the auth/onboarding phase

## 2026-04-20 — Iteration 5: Forwarding Onboarding Completion

### Objective

- Finish the forwarding-filter onboarding screen on `@solenne/ui` so the full auth/onboarding phase can be marked complete

### Completed Work

- Moved `ForwardingFilterOnboardingStep` off legacy app-local `Badge`, `Button`, and `Card` imports
- Rebuilt the forwarding setup screen around `@solenne/ui` cards, badges, and buttons while preserving:
  - forwarding address copy flow
  - Gmail verification surfacing
  - confirmation code copy flow
  - skip vs confirm completion actions
  - redirect back to `/dashboard`
- Kept the existing onboarding route semantics and tests intact while removing the last active legacy UI dependency from the onboarding surface

### Deprecated Code Removed

- Removed legacy `@/components/ui/{badge,button,card}` imports from the forwarding onboarding screen
- Closed the last active legacy UI dependency inside auth/onboarding

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the forwarding setup screen, verification panel, and CTA states
- Manual review that the skip/confirm flow and copy actions remain visible and legible in the new branded layout

### Blockers

- Auth/onboarding is now visually migrated, but the next high-risk area is still the shared planning drawer and calendar editing surface

### Next Iteration Target

- Re-skin the calendar and start refactoring the planning drawer toward shared branded interaction primitives

## 2026-04-20 — Iteration 6: Calendar Shell And Header Conversion

### Objective

- Start Phase E with the smallest useful calendar migration slice: branded route shell and branded header controls without duplicating the deeper drawer refactor

### Completed Work

- Rebuilt the `/calendar` route shell around a branded `PageHeader` and `Card` container
- Moved the active calendar header controls off the legacy button wrapper and onto `@solenne/ui`
- Re-skinned month/week toggle presentation, title treatment, and navigation controls while preserving the existing live month/week behavior and day-detail interactions

### Deprecated Code Removed

- Removed the calendar header’s dependency on the legacy app-local button wrapper

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the calendar route header, month/week toggle, and navigation controls
- Manual review that the existing calendar interaction surface still exposes the same live behavior under the new shell

### Blockers

- The calendar grid, day detail, and planning drawer body still depend on legacy route-local styling and shared legacy inputs/selects
- The next real leverage point is the shared planning drawer rather than more superficial calendar chrome work

### Next Iteration Target

- Refactor the planning drawer body onto `@solenne/ui` primitives so calendar and inbox can share the same branded editing surface

## 2026-04-20 — Iteration 7: Planning Drawer Migration And Sheet Removal

### Objective

- Move the shared planning drawer off the remaining legacy UI wrappers so calendar and inbox can build on a branded editing surface instead of the old app-local sheet/input/select stack

### Completed Work

- Added a branded `Sheet` primitive to `@solenne/ui`
- Moved the planning drawer entry, session shell, body fields, and footer actions onto `@solenne/ui`
- Preserved live drawer behaviors while re-skinning the shared editing surface:
  - candidate confidence display
  - candidate flag flow
  - create-item mode
  - all-day date/time inputs
  - save / approve / dismiss / delete actions
- Deleted the now-unused legacy app-local `sheet` wrapper file
- Replaced the calendar day-detail surface's remaining legacy button dependency and aligned its empty state/type pill usage with `@solenne/ui`

### Deprecated Code Removed

- Removed legacy planning drawer imports from `@/components/ui/{sheet,input,select}`
- Deleted `apps/web/src/components/ui/sheet.tsx` after its final consumer moved
- Removed the calendar day-detail surface’s dependency on the legacy app-local button wrapper

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the drawer shell, close affordance, form fields, and footer action grouping
- Manual review that candidate flagging, confidence display, and create/edit flows remain exposed inside the new branded drawer

### Blockers

- Calendar grid/list presentation still uses route-local styling and needs a full branded pass to close Phase E
- Inbox and dashboard leaf components still carry the remaining Material Symbols usage and several legacy app-local wrappers
- The shared drawer now uses branded primitives, but a larger shared recipe layer for field groups and item cards is still pending

### Next Iteration Target

- Finish the remaining calendar body conversion and keep reducing shared legacy UI dependencies before starting the broader inbox migration

## 2026-04-20 — Iteration 8: Inbox Leaf Cleanup And Icon Deprecation Removal

### Objective

- Remove the remaining legacy wrapper and Material Symbols usage from the operational inbox leaf surfaces so the route can keep moving without carrying old dashboard-era presentation dependencies

### Completed Work

- Moved the operational inbox leaf surfaces off legacy app-local wrappers for:
  - invite-partner form controls
  - pending invite cards and actions
  - upcoming/FYI item list actions and section headers
  - route error boundary reset action
- Re-skinned pending invites, item rows, and review cards around `@solenne/ui` badges, cards, buttons, type pills, section headers, and empty states
- Replaced Material Symbols usage in inbox/dashboard list and review surfaces with Lucide icons
- Deleted the dead Material Symbols CSS hook from `apps/web/src/styles.css`

### Deprecated Code Removed

- Removed operational inbox/dashboard imports from `@/components/ui/{button,input,label,badge,card}`
- Removed Material Symbols usage from active inbox/dashboard surfaces
- Removed the now-dead Material Symbols CSS hook from `apps/web/src/styles.css`
- Removed the error boundary’s dependency on the legacy app-local button wrapper

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of invite-partner, pending invite, candidate review, and item-list presentation inside `/inbox`
- Manual review that the migrated controls still expose resend, revoke, create-item, and drawer-open actions after the wrapper/icon swap

### Blockers

- Calendar grid/list presentation still needs a fuller branded pass before Phase E can close
- The operational inbox still contains route-local layout patterns that should be extracted into shared recipes rather than kept as one-off sections
- Legacy `apps/web/src/components/ui/*` files still exist for older non-migrated surfaces and internal wrapper-only modules

### Next Iteration Target

- Return to Phase E and finish the remaining calendar body conversion before continuing the broader inbox route extraction

## 2026-04-20 — Iteration 10: Calendar Body Conversion And Phase E Closure

### Objective

- Finish the remaining calendar body migration so the month view, week view, and day-detail path all run on the branded system and Phase E can be closed in the repo docs

### Completed Work

- Extracted semantic calendar body components for the route:
  - `CalendarItemPill`
  - `CalendarMonthCell`
  - `CalendarWeekColumn`
- Rebuilt the month grid around branded day cells instead of a single raw JSX block
- Rebuilt the week view around branded columns and shared item pills
- Unified the calendar item treatment across month and week views so the route now uses the same branded visual language throughout
- Preserved the live calendar interaction model:
  - month/week switching
  - selected-day updates
  - day-detail focus
  - create-item prefill flow
  - drawer open behavior for item editing
- Closed Phase E in the migration docs and advanced the current focus to Phase F

### Deprecated Code Removed

- Removed the remaining raw route-local calendar month/week body blocks in favor of semantic calendar components
- Removed the last calendar-route dependence on older route-local body presentation that predated the branded system

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the branded month grid, week columns, and selected-day affordances
- Manual review that the selected day, create-item action, and drawer open path still read clearly after the body extraction

### Blockers

- The operational inbox still needs a broader route-level cleanup to replace repeated local layouts with stable shared recipes
- Legacy `apps/web/src/components/ui/*` files still exist for older non-migrated surfaces and internal wrapper-only modules
- The Home route still needs its final aggregate Convex contract

### Next Iteration Target

- Continue the operational inbox migration now that the full calendar surface is closed

## 2026-04-20 — Iteration 11: Inbox Section Normalization And Token Cleanup

### Objective

- Keep pushing Phase F by replacing more route-local inbox scaffolding with branded primitives and removing design-drift risks like hardcoded member colors

### Completed Work

- Moved candidate review section headers onto the shared `SectionHeader` recipe
- Moved candidate review approve/dismiss actions onto branded `Button` primitives
- Rebuilt the household summary section around branded `AssigneeChip` and `Badge` recipes
- Removed the hardcoded member color palette from the operational inbox surface and replaced it with token-driven avatar/chip styling

### Deprecated Code Removed

- Removed hardcoded household member color values from the active inbox route
- Removed the inbox review section’s dependency on raw local header/count markup
- Removed the inbox review actions’ dependency on raw local button styling

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the household summary chips, review section headers, and review action buttons inside `/inbox`
- Manual review that review approve/dismiss actions remain visible and keyboard-reachable after the primitive swap

### Blockers

- The operational inbox still has larger route-local layout patterns that should be turned into shared recipes only once the patterns stabilize
- Legacy `apps/web/src/components/ui/*` files still exist for older non-migrated surfaces and wrapper-only modules
- The Home route still needs its final aggregate Convex contract

### Next Iteration Target

- Continue the operational inbox route migration and identify which remaining repeated sections are stable enough to extract into shared recipes

## 2026-04-20 — Iteration 12: Shared Inbox Card Extraction

### Objective

- Eliminate duplicated local card systems inside the operational inbox by extracting the repeated item/review card treatment into shared UI building blocks

### Completed Work

- Added a shared `ItemCard` recipe to `@solenne/ui`
- Added a shared dashboard item-visual map so item/review surfaces use one icon/type-color source instead of parallel local copies
- Rebuilt the operational inbox item list to use the shared `ItemCard` recipe
- Rebuilt candidate review cards to use the shared `ItemCard` recipe
- Removed the duplicate per-file icon/type visual definitions from the active inbox card surfaces

### Deprecated Code Removed

- Removed duplicated local inbox item-card structure from `ItemsList`
- Removed duplicated local inbox review-card structure from `CandidateReviewCard`
- Removed parallel item icon/type visual maps from active inbox card surfaces

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review that operational inbox item cards and candidate review cards still expose the same title, badges, meta, summary, and action affordances after the recipe extraction
- Manual review that the card-open buttons remain focusable and that footer actions remain separate from the open-card action target

### Blockers

- The operational inbox still has route-level layout/container patterns that are not yet stable enough to promote into shared recipes
- Legacy `apps/web/src/components/ui/*` files still exist for older non-migrated surfaces and wrapper-only modules
- The Home route still needs its final aggregate Convex contract

### Next Iteration Target

- Continue the operational inbox migration and identify the next stable route-level pattern to extract without overfitting to a single screen

## 2026-04-20 — Iteration 9: Original Plan Snapshot Persisted

### Objective

- Persist the full original approved migration plan text inside `docs/ui-migration/` so the repo contains both the living execution docs and the immutable starting plan

### Completed Work

- Added `docs/ui-migration/original-plan.md` as a full-text snapshot of the originally approved iterative migration plan
- Updated the migration hub so the original plan snapshot is discoverable from `docs/ui-migration/README.md`
- Updated the live status doc to note that the folder now contains both the historical plan snapshot and the living execution docs

### Deprecated Code Removed

- None in this documentation persistence iteration

### Tests Run

- None

### Visual / A11y Checks Run

- Manual documentation review only

### Blockers

- No implementation blocker changed; the next code dependency is still the remaining calendar body/grid conversion

### Next Iteration Target

- Return to Phase E and finish the remaining calendar body conversion before continuing the broader inbox route extraction

## 2026-04-20 — Iteration 13: Shared Route Layout Extraction

### Objective

- Continue Phase F by removing duplicated signed-in route wrapper grids now that the inbox, calendar, and settings page containers have stabilized around the same layout rhythm

### Completed Work

- Added a shared `PageFrame` recipe to `@solenne/ui` for signed-in route width, padding, and vertical page rhythm
- Added a shared `PageSplit` recipe to `@solenne/ui` for main-content plus sidebar layouts, including the sticky settings sidebar case and the wider operational inbox sidebar case
- Rewired the operational inbox page to use `PageFrame` and `PageSplit` while preserving:
  - household summary placement
  - candidate review list placement
  - upcoming/FYI item list placement
  - single-member invite-partner sidebar behavior
- Rewired calendar and settings route containers to use the shared `PageFrame` recipe so the route-level container pattern is no longer duplicated
- Rewired the settings main/sidebar grid to use `PageSplit` while preserving the existing anchor sections and operations sidebar content

### Deprecated Code Removed

- Removed duplicated route-local page frame classes from inbox, calendar, and settings
- Removed duplicated route-local two-column grid/sidebar wrappers from inbox and settings

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review that inbox, calendar, and settings still expose the same content order after the route wrapper extraction
- Manual review that the settings sidebar remains sticky at desktop widths and that the operational inbox invite-partner panel remains conditional on single-member households

### Blockers

- The operational inbox still has section-level panel patterns that should be extracted only after the remaining pending-invite and sidebar intro treatments stabilize
- Legacy `apps/web/src/components/ui/*` files still exist for older app-local wrapper internals
- The Home route still needs its final aggregate Convex contract and broader shared recipe pass

### Next Iteration Target

- Continue Phase F by targeting stable section-level inbox panels and pending-invite presentation, while avoiding Home aggregate-query work until the inbox surface is cleaner

## 2026-04-20 — Iteration 14: Inbox Section Intro And Pending Invite Normalization

### Objective

- Continue Phase F by collapsing the now-stable operational inbox section intro and pending-invite presentation into shared recipes without changing invite behavior

### Completed Work

- Extended the shared `SectionHeader` recipe with optional descriptions and a larger title size for panel/sidebar intros
- Replaced the route-local invite-partner sidebar intro markup with the descriptive `SectionHeader` recipe
- Replaced the pending-invite section's local title + description wrapper with the descriptive `SectionHeader` recipe
- Rebuilt pending invite cards on top of the shared `ItemCard` recipe while preserving:
  - role badges
  - duplicate-pending highlighting
  - sent/expires metadata
  - resend action
  - revoke action
  - busy-state labels and disabled states

### Deprecated Code Removed

- Removed route-local inbox section intro description markup
- Removed route-local pending-invite card structure in favor of the shared `ItemCard` recipe

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review that the invite-partner sidebar and pending-invite section keep the same heading/copy/action order after moving to shared recipes
- Manual review that pending invite resend/revoke buttons remain separate footer controls and duplicate-pending state remains visually distinct

### Blockers

- The operational inbox still has route-local list composition and invite form structure that should only be promoted after more repeated usage is clear
- Legacy `apps/web/src/components/ui/*` files still exist for older app-local wrapper internals
- The Home route still needs its final aggregate Convex contract and broader shared recipe pass

### Next Iteration Target

- Continue Phase F by looking for stable inbox list composition or form-row patterns that can be shared without overfitting to invite-only behavior

## 2026-04-20 — Iteration 15: Inbox List Section Composition Extraction

### Objective

- Continue Phase F by extracting the repeated operational inbox section header + card-list wrapper now that item, review, and pending-invite card bodies are on shared recipes

### Completed Work

- Added a shared `SectionStack` recipe to `@solenne/ui` for section header plus vertical content-list composition
- Added shared `SectionStack` spacing styles for small, medium, and large list gaps
- Rebuilt the upcoming/FYI item list sections on `SectionStack` while preserving:
  - create-item action placement
  - empty-state card handling
  - item card open behavior
  - FYI vs action item styling
- Rebuilt candidate review action/FYI groups on `SectionStack` while preserving drawer selection behavior
- Rebuilt pending invites on `SectionStack` while preserving the descriptive header and card footer actions from Iteration 14

### Deprecated Code Removed

- Removed duplicated route-local inbox `<section>` + `SectionHeader` + list-body wrappers
- Removed the remaining ad hoc `space-y-3` / `grid gap-3` list-body wrappers around inbox cards where `SectionStack` now owns the pattern

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review that upcoming, FYI, candidate review, and pending-invite groups keep their heading/count/action/body order after the wrapper extraction
- Manual review that create-item, open-item, open-candidate, resend, and revoke actions remain attached to the same visible card/list locations

### Blockers

- The operational inbox still has invite form/sidebar structure that is route-local and should only be promoted if a stable shared form/panel pattern emerges
- Legacy `apps/web/src/components/ui/*` files still exist for older app-local wrapper internals
- The Home route still needs its final aggregate Convex contract and broader shared recipe pass

### Next Iteration Target

- Continue Phase F by evaluating whether the remaining invite form/sidebar structure has a real shared pattern, otherwise shift to reducing the remaining active app-local UI wrapper consumers outside the migrated inbox surface

## 2026-04-20 — Iteration 16: Legacy App-Local UI Wrapper Removal And Phase F Closure

### Objective

- Close the remaining Phase F cleanup by deleting the dead app-local shadcn wrapper layer after every external consumer moved to `@solenne/ui`

### Completed Work

- Verified that no code outside `apps/web/src/components/ui/*` still imports `@/components/ui`
- Deleted the remaining app-local wrapper files under `apps/web/src/components/ui`
- Left `apps/web/components.json` in place as inert config metadata, but no runtime code now depends on the old wrapper directory
- Closed Phase F while leaving Phase G deferred for now
- Marked the preserved drawer/inbox/calendar parity rows complete now that the shared drawer, calendar surface, and operational inbox migration have all been verified through prior iterations

### Deprecated Code Removed

- Removed the final `apps/web/src/components/ui/*` wrapper files
- Closed the top-level legacy app-local UI wrapper deprecation row

### Tests Run

- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- No new visual surface was introduced in this cleanup slice
- Manual import audit confirmed the deleted wrapper files had no remaining external consumers

### Blockers

- Phase G is intentionally deferred for now and still needs the real aggregate Convex query for `/dashboard` when resumed
- The current Home dashboard is data-backed but still composed from multiple leaf queries in the frontend
- Transitional Home/dashboard code should be removed in the same phase once the aggregate-backed surface is live

### Next Iteration Target

- Keep Phase G deferred unless explicitly resumed; when resumed, read the Convex guidelines, design the `/dashboard` aggregate query contract, and rewire the Home dashboard to consume that aggregate view model

## 2026-04-20 — Iteration 17: Post-Phase-F Stale Shadcn Config Cleanup

### Objective

- Remove the remaining inert app-local shadcn scaffolding after Phase F closed, without changing the deferred Phase G Home dashboard contract

### Completed Work

- Deleted `apps/web/components.json` so the shadcn CLI no longer points at the removed `apps/web/src/components/ui` alias
- Removed the deleted wrapper directory from `biome.json` includes so the app source is checked without a dead-path exception
- Updated `apps/web/AGENTS.md` and `docs/web-design-system.md` to describe the app-local UI wrapper layer as removed, not merely deprecated
- Renamed the remaining stylesheet token comment away from shadcn-specific wording now that the app-local scaffold is gone

### Deprecated Code Removed

- Removed stale shadcn scaffold config for `apps/web`
- Removed the stale Biome exclusion for the deleted app-local UI wrapper directory

### Tests Run

- `pnpm exec biome check biome.json apps/web/src/styles.css`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`
- `pnpm exec biome check` was also sampled and remains red on existing app/Convex format/import-order diagnostics plus the onboarding tab semantic warning

### Visual / A11y Checks Run

- No visual surface was introduced in this cleanup slice

### Blockers

- Phase G remains intentionally deferred and still needs the real aggregate Convex query for `/dashboard` when resumed
- The current Home dashboard is data-backed but still composed from multiple leaf queries in the frontend
- Full configured Biome validation still needs a dedicated cleanup pass before it can be treated as a green repo-wide check
- Route-level loading, error boundary, and suspense behavior is still the remaining pending parity ledger row

### Next Iteration Target

- Resolve the remaining Biome validation debt or audit route-level loading/error/suspense parity, without changing the Home dashboard data contract

## 2026-04-20 — Iteration 18: Route-Level Loading State Parity Closure

### Objective

- Close the remaining route-level loading/error/suspense parity row without changing the deferred Phase G Home dashboard data contract

### Completed Work

- Added a shared `LoadingState` recipe to `@solenne/ui`
- Exported `LoadingState` from the shared UI package and added branded spinner styles with reduced-motion handling
- Rewired the app-level `LoadingScreen` component to render through `LoadingState`, preserving all existing route and suspense fallback call sites
- Marked route-level loading/error/suspense parity complete because the root error boundary already uses shared UI and route loading now uses a shared recipe

### Deprecated Code Removed

- Removed the route-local Tailwind loading spinner shell from `apps/web/src/components/LoadingScreen.tsx`

### Tests Run

- `pnpm exec biome check packages/ui/src/recipes/LoadingState.tsx packages/ui/src/index.ts packages/ui/src/styles.css apps/web/src/components/LoadingScreen.tsx biome.json apps/web/src/styles.css`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural review of the shared loading state semantics:
  - `role="status"`
  - polite live region
  - accessible label
  - reduced-motion fallback

### Blockers

- Phase G remains intentionally deferred and still needs the real aggregate Convex query for `/dashboard` when resumed
- Full configured Biome validation still needs a dedicated cleanup pass before it can be treated as a green repo-wide check

### Next Iteration Target

- Resolve the remaining Biome validation debt or continue another bounded route-surface cleanup, without changing the Home dashboard data contract

## 2026-04-20 — Iteration 19: Prototype-Exact Shell Correction

### Objective

- Correct the migration strategy from prototype-inspired implementation to exact React prototype ports with live data adapters, starting with the signed-in shell frame

### Completed Work

- Ported the prototype shell frame structure into the live authenticated layout:
  - fixed 240px desktop sidebar
  - fixed top bar with page title, notification affordance, and avatar
  - mobile slide-in sidebar overlay
  - prototype spacing, color class names, and active nav states
- Added the prototype leaf logo mark as the live shell logo, using TanStack Router navigation
- Removed the divergent mobile bottom navigation, which does not exist in `prototype-2`
- Added Tailwind theme aliases for the prototype token names so exact prototype classes like `bg-oat-light`, `text-espresso`, and `animate-slide-in-right` work in `apps/web`
- Removed the stale Material Symbols font link from `apps/web/index.html`
- Kept Phase G deferred and did not change the Home dashboard data contract

### Deprecated Code Removed

- Removed the divergent mobile bottom nav component
- Removed the post-migration shell frame that had drifted away from the prototype layout

### Tests Run

- `pnpm exec biome check apps/web/src/components/shell/Logo.tsx apps/web/src/components/shell/navigation.ts apps/web/src/components/shell/Sidebar.tsx apps/web/src/components/shell/MobileTopBar.tsx apps/web/src/routes/_auth/_layout.tsx apps/web/src/styles.css apps/web/index.html`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`
- `pnpm --filter @solenne/web build`

### Visual / A11y Checks Run

- Manual structural comparison against `prototype-2/src/components/shared/AppLayout.tsx` and `prototype-2/src/components/shared/Logo.tsx`
- Kept the logo SVG decorative because the adjacent “Solenne” text supplies the accessible link name

### Blockers

- Several migrated route bodies still need exact-port correction because prior iterations abstracted prototype layouts into shared recipes instead of copying the prototype component structure
- Phase G remains intentionally deferred; `/dashboard` will continue to differ from the prototype Home dashboard until the aggregate query work is explicitly resumed
- Full configured Biome validation still needs a dedicated cleanup pass before it can be treated as a green repo-wide check

### Next Iteration Target

- Pick the most visibly divergent non-Phase-G route surface and correct it by porting the matching `prototype-2` React component structure/classes first, then adapting only live data and behavior

## 2026-04-20 — Iteration 20: Prototype-Exact Settings Route Correction

### Objective

- Correct the Settings route body to follow `prototype-2/src/pages/SettingsPage.tsx` directly while preserving live account, household, forwarding, invite, sign-out, and delete-account behavior

### Completed Work

- Replaced the migration-specific stacked Settings layout with the prototype tabbed Settings structure:
  - account
  - connected accounts
  - household
  - notifications
- Kept live Convex wiring for:
  - profile name/timezone updates
  - forwarding setup navigation and forwarding address copy
  - household member display and owner-only member removal
  - pending invite resend/cancel actions
  - household name editing
  - sign out
  - account deletion
- Rendered the prototype Notifications tab with disabled controls because notification preference persistence is still deferred
- Removed the extra provider “Coming soon” rows from Settings because those richer integrations are not wired yet
- Deleted the now-unused migration-created Settings section wrappers and their wrapper-specific tests
- Kept `/dashboard` out of scope

### Deprecated Code Removed

- Removed the Settings route’s `PageFrame`, `PageHeader`, `PageSplit`, `Card`, `SettingsRow`, and `StatusPill` composition
- Deleted unused Settings wrapper files:
  - `AccountSection.tsx`
  - `ConnectedAccountsSection.tsx`
  - `ForwardingEmailRow.tsx`
  - `HouseholdSection.tsx`
  - `ProfileSection.tsx`
  - `ProfileSectionForm.tsx`
- Deleted wrapper-specific tests that no longer target live components:
  - `ForwardingEmailRow.test.tsx`
  - `ProfileSection.test.tsx`

### Tests Run

- `pnpm exec biome check apps/web/src/routes/_auth/_layout/settings.tsx apps/web/src/components/routes/settings`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`
- `pnpm --filter @solenne/web build`

### Visual / A11y Checks Run

- Manual structural comparison against `prototype-2/src/pages/SettingsPage.tsx`
- Verified prototype-only notification toggles are disabled rather than active no-op controls

### Blockers

- `/dashboard` remains intentionally skipped and will continue to differ from the prototype until Phase G resumes
- Inbox, calendar, auth/onboarding, and shared drawer surfaces still need exact-port review because prior migration iterations may have abstracted or reinterpreted prototype structures
- Full configured Biome validation still needs a dedicated cleanup pass before it can be treated as a green repo-wide check

### Next Iteration Target

- Continue route-by-route exact-port correction, skipping `/dashboard`; the next likely surfaces are Inbox or Calendar

## 2026-04-20 — Iteration 21: Dashboard Removal and Inbox/Calendar Correction

### Objective

- Remove the `/dashboard` route completely and correct Inbox and Calendar back toward literal `prototype-2` route structures with live data adapters

### Completed Work

- Removed `/dashboard` from the live signed-in IA:
  - deleted the route file
  - deleted the transitional data-backed Home dashboard component
  - changed root, sign-in, onboarding, invite-accept, and logo navigation fallbacks to `/inbox`
  - removed the Home nav item from the signed-in shell
- Replaced the migration-created operational inbox wrapper stack with a prototype-style route body adapted to live Convex queries and mutations:
  - review queue
  - overdue items
  - upcoming items
  - household member card
  - shared planning drawer for candidate and item detail
- Replaced the calendar route’s migration-created semantic component layer with a prototype-style month/week body adapted to live item date-range data
- Preserved live Calendar item detail through the shared planning drawer
- Updated route smoke and auth/onboarding redirect tests for `/inbox` as the signed-in landing route

### Deprecated Code Removed

- Deleted `/dashboard` and the transitional `HomeDashboardPage`
- Deleted dashboard-named inbox wrappers:
  - `CandidateReviewActions.tsx`
  - `CandidateReviewCard.tsx`
  - `CandidateReviewMeta.tsx`
  - `CandidateReviewSection.tsx`
  - `HouseholdSection.tsx`
  - `InvitePartnerSection.tsx`
  - `ItemsList.tsx`
  - `PendingInviteList.tsx`
  - `itemVisuals.tsx`
- Deleted the migration-created calendar component layer and wrapper-specific tests:
  - `CalendarView.tsx`
  - `CalendarHeader.tsx`
  - `CalendarGrid.tsx`
  - `CalendarMonthCell.tsx`
  - `CalendarItemPill.tsx`
  - `CalendarWeekColumn.tsx`
  - `WeekGrid.tsx`
  - `DayDetail.tsx`
  - `calendarUtils.ts`
  - `CalendarView.test.tsx`

### Tests Run

- `pnpm exec biome check --write apps/web/src/components/routes/inbox/OperationalInboxPage.tsx apps/web/src/components/planning/planningItemDrawerShared.ts apps/web/src/routes/_auth/_layout/calendar.tsx apps/web/src/test/shellRoutes.test.tsx apps/web/src/test/onboardingRoute.test.tsx apps/web/src/test/authRedirects.test.tsx apps/web/src/components/shell/Logo.tsx apps/web/src/components/shell/navigation.ts apps/web/src/lib/authRedirectState.ts apps/web/src/routes/sign-in.tsx apps/web/src/routes/index.tsx apps/web/src/routes/_auth/onboarding.tsx apps/web/src/components/routes/onboarding/ForwardingFilterOnboardingStep.tsx apps/web/src/components/routes/onboarding/JoinHouseholdForm.tsx apps/web/src/lib/flags.ts`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`
- `pnpm --filter @solenne/web build`

### Visual / A11y Checks Run

- Manual structural comparison against:
  - `prototype-2/src/components/app/CandidateQueue.tsx`
  - `prototype-2/src/components/app/OverdueItems.tsx`
  - `prototype-2/src/components/app/UpcomingItems.tsx`
  - `prototype-2/src/pages/CalendarPage.tsx`
- Verified no remaining `/dashboard` route, navigation, redirect, or active component references exist under `apps/web/src`

### Blockers

- Full configured Biome validation still needs a dedicated cleanup pass before it can be treated as a green repo-wide check
- Calendar’s prototype-exact route body intentionally drops the migration-only day-detail side panel; item detail remains available through the shared drawer

### Next Iteration Target

- Continue exact-port review for any remaining visible divergence, keeping `/dashboard` removed unless a new product decision reintroduces a Home surface

## 2026-04-20 — Iteration 22: Inbox Parity And Shell Metadata Follow-up

### Objective

- Fix the remaining visible parity misses called out after the Inbox/Calendar exact-port slice without reopening the deferred auth exact-port work

### Completed Work

- Restored the prototype household-card invite CTA in the `/inbox` right rail for household owners
- Reattached the live invite flow to the Inbox household card:
  - send invite
  - resend pending invite
  - cancel pending invite
  - duplicate-pending feedback
- Restored the prototype-style assignee chips on overdue and upcoming Inbox rows
- Restored the household member row support details and hover treatment in the Inbox right rail
- Switched the signed-in shell footer from placeholder copy back to live household metadata:
  - household name
  - member count
  - household initial
- Left auth/onboarding exact-port correction deferred by choice after confirming the current branded auth surface is acceptable

### Deprecated Code Removed

- None in this follow-up slice

### Tests Run

- `pnpm exec biome check apps/web/src/components/routes/inbox/OperationalInboxPage.tsx apps/web/src/components/shell/Sidebar.tsx`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`

### Visual / A11y Checks Run

- Manual structural comparison against:
  - `prototype-2/src/components/app/HouseholdMembers.tsx`
  - `prototype-2/src/components/app/OverdueItems.tsx`
  - `prototype-2/src/components/app/UpcomingItems.tsx`
  - `prototype-2/src/components/shared/AppLayout.tsx`

### Blockers

- Auth/onboarding and the shared planning drawer still remain on the earlier branded pass rather than literal prototype ports, but that work is intentionally deferred for now
- Full configured Biome validation still needs a dedicated cleanup pass before it can be treated as a green repo-wide check

### Next Iteration Target

- Continue exact-port review only where the remaining visible divergence is worth the churn, keeping auth exact-port work deferred unless product direction changes

## 2026-04-20 — Iteration 23: Close-Out Cleanup And Doc Finalization

### Objective

- Remove the final dead migration-only UI artifacts, clear the remaining scoped Biome issues, and update the migration docs so the work can be treated as closed

### Completed Work

- Converted the onboarding flow switcher from ARIA-radio buttons to native radio inputs without changing the branded presentation
- Removed migration-only `@solenne/ui` recipes that no longer had live consumers:
  - `ItemCard`
  - `PageFrame`
  - `PageSplit`
  - `SectionStack`
  - `SettingsRow`
- Removed the corresponding dead stylesheet blocks from `packages/ui/src/styles.css`
- Cleared the remaining migration-scoped Biome issues across `apps/web`, `packages/ui`, and `docs/ui-migration`
- Updated the migration hub, status snapshot, and deprecation ledger to reflect that the migration is closed and that remaining additions are accepted deferrals rather than blockers

### Deprecated Code Removed

- Removed the last dead migration-created shared route recipes from `@solenne/ui`
- Removed their unused CSS selectors from `packages/ui/src/styles.css`

### Tests Run

- `pnpm exec biome check --write apps/web packages/ui docs/ui-migration`
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`
- `pnpm --filter @solenne/web build`

### Visual / A11y Checks Run

- Verified the onboarding route still exposes a real radio-group choice through native radio inputs
- Confirmed the deleted `@solenne/ui` recipes had no remaining live consumers in `apps/web`

### Blockers

- Deferred additions in `additions-ledger.md` still depend on future product or backend work, but they are not migration blockers
- Auth/onboarding and the shared planning drawer remain on the earlier branded pass rather than literal prototype ports by explicit choice, and are accepted as the close-out state

### Next Iteration Target

- None required for migration closure; future work is product follow-up, not migration completion
