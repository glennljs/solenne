# Original Approved Plan Snapshot

This file preserves the full original migration plan text that was approved before iterative execution began. It is kept as a historical source-of-truth snapshot alongside the living migration hub and ledgers.

---

# Iterative Web UI Migration Plan: `apps/web` → `prototype-2`, With Persistent Plan and Work Log

## Summary
- Rebuild `apps/web` around the `prototype-2` design language as a replacement migration. No backward-compatibility or old-route preservation is required.
- Keep TanStack Router, Convex, auth, and live product behavior as the runtime foundation; replace the visual system, shell, route IA, and component library in-place.
- Lock the new defaults:
  - typography: `Fraunces + DM Sans`
  - route IA: `/dashboard` = Home, `/inbox` = operational inbox
  - item taxonomy: keep the existing backend model of `type` + `actionability`
  - dark mode: token-ready only, not shipped in this migration
- Persist the plan and iterative execution state inside `docs/ui-migration/` so the repo itself remains the canonical source of truth for:
  - current plan
  - progress by iteration
  - parity status
  - prototype-only additions
  - deprecated-code removals
  - next steps and blockers

## Persistent Planning and Logging System
- Create `docs/ui-migration/README.md` as the canonical migration hub.
  - Contains the current approved plan summary, phase list, sequencing rules, and links to all other migration docs.
  - This is the single entrypoint a future engineer or agent should read first.
- Create `docs/ui-migration/iteration-log.md` as the chronological work log.
  - Append one entry per iteration.
  - Required fields per entry:
    - date
    - iteration name
    - objective
    - completed work
    - deprecated code removed
    - tests run
    - visual/a11y checks run
    - blockers
    - next iteration target
- Create `docs/ui-migration/current-status.md` as the live snapshot.
  - Keep it short and current.
  - Required sections:
    - current phase
    - active surface
    - last completed iteration
    - in-progress risks
    - next 1–3 planned iterations
- Create `docs/ui-migration/parity-ledger.md` as the canonical feature-mapping sheet.
  - Columns: `Current behavior`, `Prototype coverage`, `Migration action`, `Final destination`, `Deprecated code to remove`, `Status`
- Create `docs/ui-migration/additions-ledger.md` for prototype-only additions.
  - Statuses: `wired`, `gated`, `deferred`
  - Include owner/dependency notes for incomplete additions
- Create `docs/ui-migration/deprecation-ledger.md` for all removals.
  - Columns: `Legacy surface`, `Replacement`, `Removal trigger`, `Status`, `Removed in iteration`
- Create `docs/ui-migration/iteration-template.md` so future iterations are logged consistently.
- Because these are active docs, the implementation must also update [docs/AGENTS.md](/Users/glennlee/Documents/solenne/docs/AGENTS.md:1) to register the new `docs/ui-migration/` docs and their roles.

## Key Changes
### 1. Ground truth and migration governance
- Use `docs/ui-migration/README.md` as the canonical persisted plan.
- Seed `parity-ledger.md` with the initial feature-gap inventory:
  - candidate flag form
  - confidence score
  - create-item drawer mode
  - all-day toggle and timing validation
  - invite handoff and auth redirects
  - forwarding-filter onboarding step
  - profile/account deletion/settings verification flows
  - single-member invite-partner CTA
  - route-level loading/error/suspense behavior
  - FYI vs action semantics and dismiss vs delete semantics
- Seed `additions-ledger.md` with prototype-only additions:
  - Gmail direct connect
  - notifications settings
  - richer connected accounts
  - any prototype visual section that is not yet backed by Convex
- Seed `deprecation-ledger.md` with known legacy targets:
  - `apps/web/src/components/ui/*`
  - Material Symbols usage and CSS hooks
  - old shell components
  - duplicate route-local wrappers that will be replaced by `@solenne/ui`
- Iteration rule:
  - every code iteration must update `iteration-log.md`, `current-status.md`, and any ledger rows it changes
- Completion rule:
  - a phase is not complete until its replacement is live in code and its deprecated UI is marked removed in the deprecation ledger

### 2. Replace shadcn with a branded workspace package
- Create `packages/ui` as the only source of web primitives and recipes.
- Structure:
  - `tokens.css`
  - `components/`
  - `recipes/`
  - `index.ts`
- Primitive build strategy:
  - Build directly, not on Radix: `Button`, `IconButton`, `Input`, `Textarea`, `Label`, `Badge`, `Chip`, `Card`, `Avatar`, `Separator`
  - Wrap Radix for complex surfaces: `Sheet`, `AlertDialog`, `DropdownMenu`, `Select`, `Tabs`, `Tooltip`, `Accordion`, `Checkbox`, `ToggleGroup`
- Styling rule:
  - token-driven CSS
  - `data-variant` and `data-size` attributes for variant/state styling
  - no shadcn wrapper layer
- Recipes to ship up front:
  - `TypeBadge`
  - `AssigneeChip`
  - `EmptyState`
  - `SectionHeader`
  - `PageShell`
  - `PageHeader`
  - `SettingsRow`
  - `StatusPill`
  - `ReviewListRow`
  - `ItemCard`
- Persist package progress in the iteration log:
  - which primitives landed
  - which consumers moved
  - which legacy files became removable

### 3. Token, typography, icon, and dark-mode decisions
- Adopt the prototype palette and motion system as the new web default.
- Adopt `Fraunces` for display and `DM Sans` for body/UI text.
- Remove Material Symbols usage across the app and standardize on `lucide-react`.
- Keep the current backend taxonomy and formalize the UI mapping in the design system:
  - `type`: `task|event|deadline|payment|form|pickup|bring|other`
  - `actionability`: `action|fyi`
- Dark mode is token-ready only:
  - define dark token slots now
  - do not ship or QA dark mode in this migration
- Record token and typography decisions in `docs/ui-migration/README.md` and `docs/web-design-system.md`

### 4. Route IA and product surface rewrite
- Adopt the prototype IA immediately:
  - `/dashboard` becomes Home
  - `/inbox` becomes the operational inbox
  - nav becomes `Home / Inbox / Calendar / Settings`
  - post-auth landing becomes `/dashboard`
- No compatibility route aliasing is required.
- Keep `apps/marketing` out of scope; prototype marketing surfaces are logged as `out_of_scope` in the ledgers.

### 5. Page migration order with iterative logging
#### Phase A: Foundation
- Ship `packages/ui`, token CSS, typed feature flags, design docs, and a dev-only `/design` gallery route in `apps/web`
- Add lint rules:
  - ban imports from legacy `apps/web/src/components/ui/*` outside migration shims
  - ban new app-local primitive creation where `@solenne/ui` already covers the need
  - disallow Tailwind arbitrary values in `apps/web/src/**` except inside `packages/ui`
- Update `apps/web/AGENTS.md` to stop recommending shadcn
- Update `docs/AGENTS.md` for the new active migration docs
- Log every landed primitive and every deprecated primitive still awaiting removal

#### Phase B: Shell
- Replace the current shell with the prototype-style shell using real household/user data
- Replace sidebar, mobile top bar, and bottom nav at once
- Move shell affordances to Lucide and `@solenne/ui` recipes
- Remove deprecated shell code in the same iteration series
- Log:
  - new shell completion
  - old shell removals
  - route-survival verification

#### Phase C: Settings
- Port settings first because it is the lowest-risk visual migration
- Move live profile, household, forwarding, invite, and account deletion flows into the prototype settings layout
- Omit or gate prototype-only tabs that are not wired
- Remove superseded settings UI in the same phase
- Log:
  - migrated sections
  - removed legacy settings components
  - parity checks and blockers

#### Phase D: Auth and onboarding
- Re-skin sign-in and sign-up with the new primitives
- Keep live invite redirect behavior and tests
- Merge current onboarding logic with the prototype onboarding IA:
  - create/join household first
  - email setup uses the prototype chooser + simple/advanced forwarding structure
  - current forwarding-filter step remains runtime truth where prototype flow is thinner
- Preserve settings → onboarding reopen behavior
- Remove deprecated auth/onboarding UI in the same phase
- Log:
  - route-by-route onboarding changes
  - preserved live behaviors
  - removed legacy components and styles

#### Phase E: Calendar
- Rebuild calendar in the prototype visual style while keeping current date semantics and item interactions
- Calendar remains driven by live `primaryDateAt` behavior and current create/edit/delete flows
- Use the reskinned planning drawer/session, not prototype-local detail state
- Remove deprecated calendar UI in the same phase
- Log:
  - current calendar parity
  - legacy component deletions
  - visual and interaction verification

#### Phase F: Inbox
- Port the current inbox/review behavior into the prototype inbox layout on `/inbox`
- Keep all live behaviors:
  - candidate edit / approve / dismiss / flag
  - create item
  - open item details
  - single-member invite partner behavior
- Sidebar cards must be powered by live queries, never mock buckets
- Remove deprecated inbox/dashboard UI in the same phase
- Log:
  - live behavior parity
  - route semantics confirmation
  - removed components and obsolete dashboard wrappers

#### Phase G: Home dashboard
- Build a new Convex aggregate query for `/dashboard`
- Use the prototype Home page as the visual authority, populated from real view models:
  - daily summary
  - today timeline
  - overdue count
  - review queue count
  - member workload
  - source/connectivity health
- Reuse compatible aggregation ideas from the cockpit doc where useful
- Remove transitional Home/dashboard code in the same phase
- Log:
  - final route cutover state
  - aggregate query completion
  - deprecation closure for old dashboard-only code

### 6. Planning drawer strategy
- Do not replace `PlanningItemDrawer` with the prototype side panel architecture
- Keep the current structural layers and refactor them in-place while restyling:
  - record loading
  - draft state
  - body
  - footer/actions
  - field groups
- Preserve live functional superset:
  - flag flow
  - confidence display
  - create mode
  - all-day and timing validation
  - action vs FYI behavior
  - delete vs dismiss semantics
- Remove deprecated drawer code as part of the refactor
- Log every drawer iteration explicitly because this is the highest-regression-risk shared component

### 7. Deprecated frontend code removal policy
- Deprecated frontend code removal is a required part of the migration, not later cleanup.
- Every iteration must include:
  - the new replacement
  - the import migration
  - deletion or explicit deprecation tracking for dead components, obsolete styles, unused helpers, and unreachable route-specific UI
- No phase is complete while both are true:
  - the replacement exists
  - the replaced code still exists without an active consumer
- Removal targets include:
  - `apps/web/src/components/ui/*`
  - superseded shell components
  - route-local card/row/chip wrappers duplicated by `@solenne/ui`
  - Material Symbols CSS and icon helpers
  - stale prototype-inspired scaffolding that never got wired
  - redundant one-off style utilities or token definitions
- `deprecation-ledger.md` is the authoritative checklist for removal progress

### 8. Feature flags and incomplete additions
- Add a typed web-only feature-flag registry even though backward compatibility is not required
- Flags exist only to control incomplete prototype-only additions, not to preserve old UIs
- Initial flags:
  - `gmailDirectConnect`
  - `notificationsSettings`
  - `newWebShell` only if shell lands before all surfaces are complete
- No inert controls ship:
  - if not wired, it must be omitted, clearly disabled with intent, or gated from production entirely
- Log every flag state change and every gated addition in the iteration log

## Public Interfaces and Data Contracts
- New workspace package: `@solenne/ui`
  - public exports are the design tokens, primitives, and recipes used by `apps/web`
- New Convex dashboard aggregate query for Home
  - fixed UI-facing contract:
    - daily summary text or structured summary data
    - today items
    - overdue count
    - upcoming count
    - review-queue count
    - member workload
    - source/connectivity status
- Typed feature-flag registry in web for prototype-only additions
- No backend type-model migration is needed for item taxonomy
  - the backend already supports the target type system; the work is design-system mapping and UI consistency

## Test Plan
- Extend existing RTL/Vitest coverage before major route replacement so live behavior remains locked while visuals change
- Add migration smoke coverage for:
  - `/dashboard` Home landing
  - `/inbox` operational inbox
  - nav highlighting and shell behavior on desktop/mobile
  - sign in / sign up / accept invite
  - create household / join household / complete forwarding setup
  - candidate edit / approve / dismiss / flag
  - manual item create / edit / delete
  - calendar month/week navigation and day detail
  - settings edits, invite resend/revoke, member removal, account deletion, sign out
- Add visual regression coverage for:
  - `/design` gallery
  - shell
  - auth
  - onboarding
  - inbox
  - calendar
  - settings
  - Home dashboard
- Add removal verification to CI and review:
  - fail on unused legacy component imports
  - fail on remaining imports from deprecated UI paths after their phase closes
  - fail on deprecation-ledger entries marked complete if files still exist
- Accessibility acceptance for every migrated route:
  - keyboard navigation
  - focus states
  - drawer/dialog focus trap
  - contrast
  - tab order
  - reduced-motion behavior
- Every logged iteration must record which tests and checks were run

## Assumptions and Defaults
- `apps/web` is the only in-scope app for this migration
- `apps/marketing` stays separate even though `prototype-2` contains marketing surfaces
- No backward-compatibility requirement means old route semantics, old chrome, and old primitives do not need to coexist
- `Fraunces + DM Sans` is the locked typography system
- Dark mode is architected for later, not shipped now
- The live backend item model is sufficient; no taxonomy redesign is required
- The prototype is the visual and IA authority, but live Convex behavior remains the source of truth wherever the prototype is only mock UI
- The persisted source of truth for iterative execution is `docs/ui-migration/`, not an external ticket system
- Every implementation iteration must leave behind an updated status snapshot and append-only work log so the migration can proceed cleanly across multiple sessions
