# Expo Mobile Migration Checklist

This checklist is the source of truth for the 0-to-1 Expo migration of the signed-in Solenne web app into `apps/mobile`. The target is a 1:1 functionality port from `apps/web`, with visual parity to the Solenne design language and native adaptations where appropriate, such as a bottom tab bar, native sheets, native date/time pickers, native dialogs, secure storage, and deep links.

## Agent Instructions

Before working on any checklist item:

1. Read `apps/mobile/AGENTS.md`.
2. If the task touches shared backend or Convex APIs, read `convex/AGENTS.md` and `convex/_generated/ai/guidelines.md` before editing Convex code.
3. Inspect the current web implementation in `apps/web` for the matching feature. Treat web behavior as the product contract unless this checklist explicitly says otherwise.
4. Clarify ambiguity before implementation when a decision could affect existing customers, uptime, backward compatibility, data contracts, or user-visible behavior.
5. Do not run dev servers. The project owner keeps dev servers running in the background.

When completing a checklist item:

1. Keep the implementation scoped to the item.
2. Preserve web behavior, analytics event names, Convex API usage, and permission gates unless a deliberate native/mobile exception is documented.
3. Add or update focused tests where the item touches shared logic, data contracts, auth, navigation, mutations, or important user workflows.
4. Run the smallest relevant verification commands available, such as typecheck, unit tests, or targeted test files.
5. Update this checklist in the same change:
   - Change the checkbox from `[ ]` to `[x]` only when the acceptance criteria are met.
   - Add a `Completed:` note with date, summary, and verification command.
   - Add a `Left out:` note for any intentionally deferred behavior.
   - Add a `Follow-up:` note for new issues discovered during implementation.
   - If the item is partially done, leave it unchecked and add a `Progress:` note instead.

Status note format:

```md
Completed: YYYY-MM-DD - Summary. Verified with `command`.
Left out: None.
Follow-up: None.
```

## Global Parity Requirements

- The mobile app must use the same Convex backend and preserve existing backend contracts.
- Existing users must not lose access or need to recreate accounts, households, invites, items, emails, or preferences.
- Visual design should match the web app's Solenne theme: Fraunces display typography, DM Sans body typography, cream/oat/sage/espresso palette, item type colors, compact cards, and restrained product UI.
- Native adaptations are expected for navigation, modals, sheets, date/time inputs, alerts, deep links, secure storage, keyboard avoidance, and safe areas.
- Public acquisition flows remain in `apps/marketing`.
- Web-specific browser concerns remain in `apps/web`.
- Shared runtime-neutral logic should move to shared packages only when it avoids duplicating important domain behavior.

## Migration Checklist

### M00: Mobile App Foundation

- [x] Bootstrap `apps/mobile` as an Expo TypeScript app.
- [x] Add scripts for development, typecheck, lint/test where appropriate.
- [x] Configure TypeScript, workspace package metadata, and path aliases for shared imports.
- [x] Add Expo app entrypoint, root layout, safe area setup, and base error/loading states.
- [x] Add mobile environment documentation for Convex URL, auth redirect scheme, and analytics keys.

Completed: 2026-05-01 - Added the Expo TypeScript app foundation with native entrypoint, app config, safe-area root shell, required Convex env validation, mobile env docs, workspace scripts, and root typecheck coverage. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm --filter @solenne/web typecheck`, `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-export`, and `pnpm typecheck`.
Left out: Native auth, analytics runtime wiring, fonts, navigation, and feature screens are deferred to later migration items.
Follow-up: None.

Acceptance criteria:

- `@solenne/mobile` can be installed and typechecked from the monorepo.
- The blank app renders a stable root shell without depending on browser APIs.
- Missing required env vars fail with a clear user-facing message.

### M01: Native Design System Parity

- [x] Add relevant frontend guidelines from ../apps/web/AGENTS.md to AGENTS.md
- [x] Implement Nativewind for styling
- [x] Extract or mirror Solenne tokens from `packages/ui/src/tokens.css` into a runtime-neutral source consumable by React Native.
- [x] Add native primitives for button, icon button, input, textarea, card, badge, status pill, type badge, avatar, separator, sheet, alert dialog, select, and date/time picker.
- [x] Configure native font loading for Fraunces, DM Sans, and IBM Plex Mono or documented closest acceptable fallbacks.
- [x] Build a temporary native design gallery during migration.
- [x] Remove the temporary native design gallery once primitives are in active use.

Completed: 2026-05-01 - Added mobile frontend conventions, Nativewind/Metro/Tailwind setup, runtime-neutral Solenne tokens, native typography/font loading, core mobile primitives, and a temporary design gallery wired into the current mobile shell. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-m01-export`, and `pnpm typecheck`.
Completed: 2026-05-13 - Removed the temporary design gallery route, Settings entrypoint, and gallery-only components now that primitives are exercised in the live mobile screens. Added `apps/mobile` to root Biome coverage and changed the mobile lint script to run Biome against the mobile app. Verified with `pnpm --filter @solenne/mobile lint` and `pnpm --filter @solenne/mobile typecheck`.
Left out: Visual screenshot QA on device/simulator is intentionally not required for this milestone.
Follow-up: None.

Acceptance criteria:

- Core native primitives visually match web equivalents within native constraints.
- Item type colors, spacing, radii, and typography are consistent with the signed-in web app.

### M02: Navigation Shell

- [x] Choose and configure Expo Router or React Navigation for signed-out stack, onboarding stack, signed-in tab shell, and nested detail screens.
- [x] Upgrade `apps/mobile` to Expo SDK 55 for the SDK 55 native-tabs API.
- [x] Implement native bottom tabs for Inbox, Calendar, Emails, and Settings.
- [x] Use Expo Router native tabs with platform-native tab icons for the scaffolded signed-in shell.
- [x] Scaffold Inbox, Calendar, Emails, and Settings pages with fake data shaped after the Convex schema.
- [x] Remove the temporary native design gallery after the migrated screens exercise the primitives.
- [x] Implement authenticated route gating equivalent to web `_auth`.
- [x] Implement no-household redirect behavior to onboarding.
- [x] Preserve deep-linkable paths for invite acceptance, email verification, email detail, and onboarding targets.

Progress: 2026-05-01 - Upgraded `apps/mobile` to Expo SDK 55, added a temporary signed-in demo shell with Expo Router native tabs for Inbox, Calendar, Emails, and Settings, platform-native tab icons, screen scaffolds backed by schema-shaped local fake data, native product-tour `testID` equivalents for forwarding/candidates/sections, and a Settings entrypoint to the design gallery. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-sdk55-ios-export`, `pnpm --filter @solenne/mobile exec expo export --platform android --output-dir /tmp/solenne-mobile-sdk55-android-export`, and `pnpm typecheck`.
Progress: 2026-05-13 - Removed the temporary design gallery route and Settings entrypoint after the signed-in screens replaced the scaffold as the active primitive coverage surface. Verified with `pnpm --filter @solenne/mobile lint` and `pnpm --filter @solenne/mobile typecheck`.
Progress: 2026-05-05 - Wrapped signed-in tabs in Convex-authenticated route gating, routed unauthenticated users to Sign In, and routed authenticated users without a default household to Onboarding. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-auth-ios-export`, and `pnpm typecheck`.
Completed: 2026-05-12 - Completed the navigation-shell route surface by adding the missing native `/verify-email` deep-link route, preserving email verification, invite handoff, onboarding, and email detail paths in Expo Router. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm typecheck`.
Left out: Full signed-out/onboarding implementations and nested non-email detail screens remain deferred to their owning migration items.
Follow-up: None.

Acceptance criteria:

- Authenticated users land on Inbox.
- Unauthenticated users land on Sign In.
- Signed-in users without a household land on Onboarding.
- The native tab bar replaces the web sidebar/mobile drawer while preserving destinations.
- During the temporary scaffold phase, the app may boot directly into a fake signed-in tab shell with no authentication.

### M03: Convex And Auth Runtime

- [x] Add schema-shaped local demo data for scaffolded signed-in screens without touching Convex contracts.
- [x] Wire `ConvexReactClient` and Convex auth for React Native.
- [x] Store auth tokens with native secure/encrypted storage rather than browser local/session storage.
- [x] Port password sign in and sign up.
- [x] Port email verification and resend verification.
- [x] Port Google auth with native redirect handling.
- [x] Port invite handoff from `/accept-invite`.
- [x] Port sign out and analytics reset behavior.

Progress: 2026-05-01 - Added local demo users, household, members, forwarding source, messages, extraction candidates, items, invites, and notification preferences so the mobile screens can be built before authentication. Verified with `pnpm --filter @solenne/mobile typecheck`.
Progress: 2026-05-05 - Added the mobile Convex Auth provider, Expo SecureStore-backed token storage, signed-out Sign In/Sign Up route placeholders, and an authenticated Onboarding target for no-household redirects. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-auth-ios-export`, and `pnpm typecheck`.
Completed: 2026-05-05 - Ported native password sign in and sign up screens from the web password auth flow, including Convex `signIn("password", ...)`, matching error copy, secure-session handoff, verification-required messaging, and resend from the auth form. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-password-auth-ios-export`.
Progress: 2026-05-05 - Email verification route handling intentionally skipped by product direction so the next slice can focus on signed-in app usage.
Progress: 2026-05-05 - Wired mobile Settings and Account sign-out through Convex Auth, route replacement back to `/sign-in`, and real current-user display from `api.users.getCurrentUser`. Verified with `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-10 - Ported invite handoff as `app/accept-invite.tsx`. Reads `?token=`, calls `api.invites.prepareInviteRedirect`, then routes authenticated users to `/onboarding?invite=<id>` and unauthenticated users to `/sign-up?postAuth=onboarding&invite=<id>`. Status error branches (expired/accepted/revoked/missing) route to `/onboarding?inviteStatus=<status>`. Registered `accept-invite` in the root `Stack`. Verified with `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-12 - Added the native `/verify-email` route with verification, resend, auth completion redirects, and verification analytics. Added Google auth to the native password auth screens using Convex Auth OAuth redirects, `expo-web-browser` native auth sessions, app-scheme callback handling, and mobile-safe Convex redirect validation. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm exec vitest run convex/auth.vitest.ts`, `pnpm typecheck`, and `pnpm check:react-singleton`.
Left out: Replacing the remaining demo screen data with real Convex queries remains deferred to the owning screen migration items.
Follow-up: None.

Acceptance criteria:

- Password auth, email verification, Google auth, invite redirect, and sign out work on iOS and Android.
- Existing Convex auth/session behavior remains compatible with web.

### M04: Analytics And Logging

- [x] Port the typed analytics event surface from `apps/web/src/lib/analytics.ts`.
- [x] Replace `posthog-js` with the native PostHog SDK.
- [x] Add platform, app version, and build number to mobile events.
- [x] Port user identification/reset behavior from the web telemetry bridge.
- [x] Add a mobile logger abstraction that avoids browser-only APIs.

Completed: 2026-05-10 - Added `posthog-react-native` with Expo support dependencies, centralized the analytics event contract in `@solenne/analytics`, added a typed mobile analytics wrapper matching the web event surface, mobile event metadata (`runtime`, `platform`, app id/version/build), a conditional native PostHog provider, a TelemetryBridge for manual page views plus user identify/household group/reset behavior, sign-out analytics reset, and a browser-free redacting logger. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm typecheck`, and `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-m04-ios-export`.
Completed: 2026-05-13 - Completed the non-M11 screen-level analytics audit by adding mobile Calendar view/range/create/open events, onboarding household/invite/email-setup/forwarding events, Settings tab/mutation/forwarding events, and missed-extraction feedback submission tracking while preserving shared web event names and mobile metadata. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile lint`.
Left out: Product tour and beta feedback analytics remain deferred with M11.
Follow-up: None.

Acceptance criteria:

- Existing event names and payload shapes remain compatible with web analytics.
- Mobile events are distinguishable by platform/build metadata.

### M05: Onboarding Port

- [x] Port create household flow.
- [x] Port join household by invite flow, including pending/accepted/expired/missing/revoked states.
- [x] Port onboarding tab/choice behavior for create versus join.
- [x] Port forwarding setup chooser.
- [x] Port simple forwarding setup.
- [x] Port advanced Gmail filter setup and forwarding completion state.
- [x] Replace browser clipboard/link handling with native clipboard and linking APIs.

Completed: 2026-05-10 - Replaced the `AuthPlaceholderScreen` onboarding route with a real `OnboardingScreen`. New components under `src/screens/onboarding/`: `HouseholdChooser`, `OnboardingTabSwitcher`, `CreateHouseholdForm`, `JoinHouseholdForm`, `InvitePreviewCard` (handles pending/accepted/expired/missing/revoked), `EmailSetupWizard`, `SetupChooser`, `SimpleForwarding`, `AdvancedForwarding`, `ForwardingAddressCard`, `ForwardingStepLayout`, `CopyButton`, `CopyInline`. Native APIs: `expo-clipboard` for copy, `expo-linking` for external URLs. Invite status helpers imported from new `@solenne/invites` shared package. Verified with `pnpm --filter @solenne/mobile typecheck`.

Acceptance criteria:

- A new user can create a household and reach Inbox.
- An invited user can accept an invite and reach Inbox.
- Forwarding setup status is persisted through the same Convex mutations as web.

### M06: Inbox Screen

- [x] Port household forwarding hint.
- [x] Port empty inbox state.
- [x] Port first candidate banner behavior.
- [x] Port candidate queue with type filtering.
- [x] Port candidate approve, dismiss, and open actions.
- [x] Port grouped item sections: overdue, due soon, upcoming events, waiting on, and done.
- [x] Port quick actions: mark done, move to waiting, reopen.
- [x] Port create item entrypoint.
- [x] Preserve stable native `testID` anchors for forwarding, candidate queue, and sections.

Progress: 2026-05-06 - Added a native create-item FAB entrypoint to the Inbox tab that opens the shared create-item sheet. Verified with `pnpm --filter @solenne/mobile typecheck`.
Progress: 2026-05-08 - Replaced the mobile Inbox demo scaffold with real Convex forwarding, pending candidate, member, and item queries; grouped real items into overdue/needs action/upcoming/waiting/done sections; wired item open plus mark done, move waiting, reopen, candidate approve, and candidate dismiss actions; and preserved native tour `testID` anchors for forwarding, candidate queue, and inbox sections. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm typecheck`.
Left out: Analytics parity, candidate detail/open-in-sheet mode, candidate type filtering, assignee filtering, persistent first-candidate banner dismissal, and native product tour demo rows remain deferred.
Follow-up: Wire the FAB/source tracking and inbox candidate/item events into M04 analytics once the mobile analytics surface exists.
Completed: 2026-05-11 - Finished the remaining inbox candidate behavior: shared user-scoped first-candidate banner state with show/dismiss analytics, native candidate type filtering, candidate open into the planning sheet, approve/dismiss/open/filter analytics, and matching inbox item/empty/forwarding analytics. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm typecheck`.
Left out: Native product tour overlay/demo rows and assignee filtering remain deferred because they are not part of the active M06 checklist rows.
Follow-up: None.
Completed: 2026-05-13 - Added native assignee filtering for Inbox item sections, including Mine/member/Everyone controls, persisted filter selection, matching web analytics, and filtered-empty copy. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile lint`.
Left out: Native product tour overlay/demo rows remain deferred with M11 product tour work.
Follow-up: None.

Acceptance criteria:

- Inbox data comes from the same Convex queries as web.
- Candidate and item mutations match web behavior and analytics.
- Empty-household tour demo-row parity is deferred with M11 product tour work.

### M07: Planning Item Native Sheet

- [x] Port candidate, item, and create modes into a native bottom sheet or full-height modal.
- [x] Port title editing.
- [x] Port item type selection.
- [x] Port actionability/category selection.
- [x] Port timing mode selection: no date, starts, starts and ends, due.
- [x] Port all-day behavior.
- [x] Port start/end/due native date/time inputs.
- [x] Port assignee selection.
- [x] Port location and summary fields.
- [x] Port confidence display for candidates.
- [x] Port extracted source/evidence display.
- [x] Port view full email behavior.
- [x] Port save, approve, dismiss candidate, flag candidate, create item, dismiss item, mark done, move waiting, and reopen actions.
- [x] Port planning validation from the web shared logic.

Progress: 2026-05-06 - Added `@gorhom/bottom-sheet` infrastructure, converted the mobile Sheet primitive and dependent Select/DateTimePicker/settings sheets to the bottom-sheet API, and added the first create-only planning sheet with title, type, category, timing, all-day, native date/time pickers, assignee, location, notes, and `api.items.create`. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: Candidate and existing-item modes, non-create item/candidate actions, evidence and email context, analytics parity, and source-specific close/reset behavior were deferred at this stage.
Follow-up: Resolved by later M07 progress and the 2026-05-12 completion below.
Progress: 2026-05-06 - Extracted the web planning form and editable payload helpers to `@solenne/planning`, kept the web DOM focus behavior in the web adapter, and wired the mobile create sheet through the shared payload builder so create-mode date and range validation match web. Verified with `pnpm --filter @solenne/web typecheck` and `pnpm --filter @solenne/mobile typecheck`.
Left out: Candidate and existing-item modes still needed to consume the same shared validation when those mobile modes were implemented.
Follow-up: Resolved by later M07 progress.
Progress: 2026-05-06 - Refactored the mobile create sheet to keep one shared `PlanningFormState`, use `setPlanningTimingMode` and shared all-day formatting transitions, accept create-sheet source and initial draft values, and seed all-day start dates from Calendar day/cell create actions. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: Candidate and existing-item modes, source analytics, and non-create item/candidate actions were deferred at this stage.
Follow-up: Resolved by the 2026-05-12 completion below.
Progress: 2026-05-08 - Added existing-item mode to the native planning sheet, loading item details with `api.items.getById`, hydrating the shared planning form state, and saving edits through `api.items.update`. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm typecheck`, and `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-calendar-item-ios-export`.
Left out: Candidate mode, evidence/email context, analytics parity, dismiss item, mark done, move waiting, and reopen actions were deferred at this stage.
Follow-up: Resolved by the 2026-05-12 completion below.
Completed: 2026-05-12 - Completed candidate/item/create native sheet parity by adding candidate and approved-item email source/evidence context, candidate confidence context, full-email navigation with highlight params, candidate save/approve/dismiss/flag actions, create-item tracking, item save/dismiss actions, and item status actions for mark done, move waiting, and reopen. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: None.
Follow-up: None.

Acceptance criteria:

- Every Convex mutation currently reachable from the web planning drawer is reachable from mobile where the same mode applies.
- Validation, analytics, and close/reset behavior match web.

### M08: Calendar

- [x] Move reusable calendar model helpers into a shared runtime-neutral module if needed.
- [x] Port month view.
- [x] Port week view.
- [x] Port day view.
- [x] Port range previous/next behavior.
- [x] Port view toggle behavior.
- [x] Port refresh/loading behavior with cached visible items where applicable.
- [x] Port item open behavior.
- [x] Port create-from-toolbar behavior.
- [x] Port create-from-day/cell behavior.
- [x] Port legend and item type indicators.

Progress: 2026-05-06 - Added a Calendar create-item FAB that opens the same native create-item sheet. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: Create-from-day/cell with seeded dates, item open flows, complete calendar views, and shared planning-sheet parity remain deferred.
Follow-up: Seed the sheet with selected calendar dates when day/cell creation is ported.
Completed: 2026-05-06 - Wired Calendar toolbar/day/cell create actions into the shared create sheet; toolbar/FAB keep web parity by only seeding the selected day from day view, while day/cell actions seed an all-day `startAt`. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: Item open flows, complete calendar views, real Convex calendar data, analytics parity, and seeded due-date variants remain deferred.
Follow-up: Replace demo calendar data with shared calendar model/data once the full Calendar port resumes.
Completed: 2026-05-08 - Added `@solenne/calendar` for runtime-neutral calendar date/range/grouping helpers, updated web calendar helpers to re-export the shared model, and switched mobile Calendar to `api.items.listByHouseholdAndDateRange` with per-range cached visible items and native loading/refresh states. Verified with `pnpm --filter @solenne/web exec vitest run src/components/routes/calendar/calendarModel.test.ts`, `pnpm --filter @solenne/web typecheck`, `pnpm --filter @solenne/mobile typecheck`, `pnpm typecheck`, and `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-calendar-ios-export`.
Left out: Calendar item open/edit flows, analytics parity, assignee filtering, legend UI, and final parity review for month/week/day layouts remain deferred.
Follow-up: Wire calendar item rows into the item planning sheet once M07 existing-item mode is ported.
Completed: 2026-05-08 - Wired Calendar day and week agenda rows to open the native planning sheet in existing-item mode using `api.items.getById` and `api.items.update`. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm typecheck`, and `pnpm --filter @solenne/mobile exec expo export --platform ios --output-dir /tmp/solenne-mobile-calendar-item-ios-export`.
Left out: Analytics parity and assignee filtering remained deferred.
Follow-up: Add analytics events once M04 mobile analytics exists.
Completed: 2026-05-08 - Finished M08 Calendar parity by adding the native item type legend, colored type indicators in agenda rows, item opening through week/day/month selected-day agenda rows, dot-only month cells with a selected-day list below by mobile design preference, and a final range/view-toggle parity pass. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: Analytics parity remains deferred because M04 mobile analytics is not implemented; assignee filtering and direct item opening inside month cells remain outside this slice.
Follow-up: Add calendar analytics events after M04, and revisit assignee filtering when mobile member filtering becomes the active slice.
Completed: 2026-05-13 - Added Calendar analytics for view changes, range navigation, toolbar/FAB/day-cell create starts, item opens, and the paired inbox item-open event for calendar-origin opens. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile lint`.
Left out: Assignee filtering and direct item opening inside month cells remain outside this slice.
Follow-up: Revisit assignee filtering when mobile member filtering becomes the active slice.
Completed: 2026-05-13 - Added native assignee filtering for Calendar using the same Mine/member/Everyone controls, persisted filter selection, shared filter matching semantics, and calendar assignee-filter analytics before grouping items by day. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile lint`.
Left out: Direct item opening inside month cells remains outside this slice.
Follow-up: None.

Acceptance criteria:

- Month, week, and day views show the same items as web for the same household/date range.
- Calendar create/open flows use the shared planning sheet.

### M09: Emails

- [x] Port paginated ingested email list.
- [x] Port email list row metadata.
- [x] Port email detail header.
- [x] Port normalized email body rendering.
- [x] Decide and document whether mobile uses a constrained WebView, sanitized text fallback, or both for HTML email bodies.
- [x] Port candidate review from email detail.
- [x] Port promoted item open behavior.
- [x] Port missed extraction feedback.
- [x] Preserve highlight support when opening an email from a planning item.

Completed: 2026-05-09 - Replaced the mobile Emails list demo source with `api.households.getCurrentHousehold` and paginated `api.ingestion.listMessagesByHousehold`, preserving the `EmailCard` render path through a data adapter. Added a native "Load more" `Button` (shown when `status === "CanLoadMore"`) and an unobtrusive loading text (shown when `status === "LoadingMore"`). Loading, empty, and no-household states are simple and consistent. No demo-data dependency remains for the list view. Verified with `pnpm --filter @solenne/mobile typecheck`.
Progress: 2026-05-09 - Replaced the mobile Email detail demo lookup with `api.ingestion.getMessageForReview`, preserving the existing detail layout while loading real subject, sender, dates, attachment descriptors, normalized text, and candidates for selected real emails. Verified with `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-09 - Added list-row attachment metadata, completed the real-data detail header with `toAddresses` and defensive sender/date separator rendering, wired source-aware native back labels, ported email-detail approve/dismiss actions with busy/error state, added candidate-row confidence display and row tap review behavior through the native planning sheet, opened promoted items through item mode, and added missed-extraction feedback via `api.ingestion.flagMissedExtraction`. Verified with `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-09 - Documented and implemented the mobile body-rendering decision: mobile uses `react-native-render-html` as a constrained native HTML renderer when `normalizedHtml` is present, falls back to `normalizedText`, blocks email images by default with a privacy toggle, opens only `http`, `https`, and `mailto` links through native Linking, and supports first-match highlighting for planning-item evidence text. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: None.
Follow-up: None.

Acceptance criteria:

- Email pagination, detail loading, candidate actions, promoted item opening, and missed extraction feedback match web.
- HTML rendering is safe and legible on mobile.

### M10: Settings

- [x] Port native settings index.
- [x] Port Account settings: profile, email display, sign out.
- [x] Port Product tour reset mutation plumbing; native replay UI is deferred with M11.
- [x] Port account deletion confirmation.
- [x] Port Notification settings: email master toggle, processing receipts, due reminders, assignment alerts, weekly digest.
- [x] Port Connected settings: forwarding address and Gmail setup entrypoint.
- [x] Port Household settings: member list, owner gate, remove member.
- [x] Port pending invitations: invite composer, resend, revoke, duplicate invite messaging.
- [x] Port household name editing.
- [x] Port household timezone editing.

Progress: 2026-05-05 - Settings index and Account now display the real authenticated user's name/email where available, and both sign-out entrypoints call Convex Auth before returning to `/sign-in`. Verified with `pnpm --filter @solenne/mobile typecheck`.
Progress: 2026-05-05 - Replaced Settings demo data for household details, household members, owner-only pending invites, forwarding inbox/address, and notification preferences with read-only Convex queries. Verified with `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-05 - Wired mobile Settings mutations for profile name, product tour reset, account deletion, notification preferences, household name/timezone, member removal, and invite send/resend/revoke, plus the Gmail setup entrypoint back to onboarding. Verified with `pnpm --filter @solenne/mobile typecheck`.
Left out: Native product tour overlay/replay implementation remains deferred in M11, and analytics identify/reset/event parity remains in M04.
Follow-up: Revisit Settings after M04 and M11 only when native product tour work is reactivated, so replayed tours and settings mutations emit the same analytics events as web.
Completed: 2026-05-13 - Added Settings analytics for account/notifications/connected/household sub-screen views, profile updates, account deletion, forwarding-address copies, Gmail setup opens, household name/timezone updates, member removal, and invite send/resend/revoke events. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile lint`.
Left out: Native product tour overlay/replay analytics remain deferred with M11.
Follow-up: None.
Completed: 2026-05-13 - Removed the visible mobile Settings replay-product-tour controls from the Settings index and Account settings while M11 product tour remains deferred. Verified with `pnpm --filter @solenne/mobile typecheck` and `pnpm --filter @solenne/mobile lint`.
Left out: Native product tour overlay, replay UI, and replay analytics remain deferred with M11.
Follow-up: None.

Acceptance criteria:

- All current settings queries and mutations remain available from mobile.
- Owner-only controls are hidden or disabled for non-owners as on web.

### M11: Product Tour And Beta Feedback

Deferred: 2026-05-12 - Product tour implementation is paused because current native-tour approaches are not working well enough to ship. Do not treat native tour overlay, auto-start, manual replay, complete/skip handling, or empty-inbox demo rows as blockers for the current mobile migration slice unless product direction changes.

- [ ] Replace Joyride with a native tour implementation or custom overlay.
- [ ] If product direction reinstates native tours, use `docs/old/product-tour-flow.md` as historical reference before defining the current mobile contract.
- [ ] Preserve auto-start eligibility.
- [ ] Preserve manual replay from Settings.
- [ ] Preserve complete, skip, and reset mutations.
- [ ] Preserve demo candidate/item behavior for empty inboxes.
- [ ] Port beta feedback prompt as a native toast/modal.
- [ ] Port beta feedback rating, comment, dismiss, snooze, and submit behavior.

Acceptance criteria:

- Product tour and beta feedback emit the same analytics events as web.
- New households with no real items can complete the tour once product tour work is reactivated.

### M12: Native Platform Integrations

- [x] Add clipboard support for forwarding addresses and relevant setup values.
- [x] Add linking support for Gmail confirmation URLs and external legal/marketing URLs.
- [x] Add keyboard avoidance across auth, onboarding, planning, email feedback, and settings forms.
- [x] Add safe-area handling across all screens and modals.
- [x] Add native haptics for high-value actions where appropriate.
- [x] Decide whether push notifications are in scope for 1.0 or deferred after email notification parity.

Completed: 2026-05-12 - Finished the M12 native platform integration pass: added native haptics for successful copy/save/approve/dismiss/flag/status/settings actions, linked the native auth legal footer to the marketing Terms and Privacy pages, wired the remaining settings marketing link, extended keyboard avoidance to onboarding, email feedback, and settings form surfaces, and configured bottom sheets for keyboard resizing while preserving existing safe-area handling. Decided to defer push notification runtime/infrastructure until after email notification parity. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm typecheck`, and `pnpm check:react-singleton`.
Left out: Native push notification permissions, device-token registration, delivery pipeline, and enabled push settings UI remain deferred after email notification parity.
Follow-up: Validate keyboard behavior and haptic feel on physical iOS/Android internal builds during M15 smoke testing.

Acceptance criteria:

- No shipped mobile workflow depends on browser-only APIs.
- Platform-specific behavior is documented when it differs from web.

### M13: Shared Logic Refactor

- [x] Identify web logic that should be shared instead of duplicated.
- [x] Move calendar model/date range helpers to a runtime-neutral package or module.
- [x] Move inbox grouping/display helpers to a runtime-neutral package or module.
- [x] Move item date labels to a runtime-neutral package or module.
- [x] Move item type config to a runtime-neutral package or module.
- [x] Move invite/auth error mapping to a runtime-neutral package or module.
- [x] Move planning payload validation to a runtime-neutral package or module.
- [x] Keep DOM, Tailwind, and React DOM-specific code out of shared modules.

Progress: 2026-05-06 - Added the runtime-neutral `@solenne/planning` workspace package for item type options, planning form state, timing parsing/formatting, timing mode transitions, validation, payload building, and form comparison. Updated the web planning drawer adapter and mobile create sheet to consume it without moving DOM focus behavior into the shared package. Verified with `pnpm --filter @solenne/web typecheck` and `pnpm --filter @solenne/mobile typecheck`.
Left out: Calendar helpers, inbox grouping/display helpers, item date labels, item type config, and invite/auth error mapping remain in their current app-local modules.
Follow-up: Add focused unit tests for `@solenne/planning` as part of M14 planning validation coverage.
Completed: 2026-05-08 - Added the runtime-neutral `@solenne/calendar` workspace package for calendar view modes, date keys, visible ranges, offset ranges, month/week grids, item time formatting, and grouping by calendar date. Verified with `pnpm --filter @solenne/web exec vitest run src/components/routes/calendar/calendarModel.test.ts`, `pnpm --filter @solenne/web typecheck`, `pnpm --filter @solenne/mobile typecheck`, and `pnpm typecheck`.
Completed: 2026-05-10 - Extracted invite status helpers (`InviteRole`, `InviteLookupStatus`, `InviteLookupInfo`, `PendingInviteView`, `formatInviteRole`, `formatInviteTimestamp`, `normalizeInviteEmail`, `isDuplicateInviteError`, `getInviteLookupMessage`, `getInviteActionMessage`) into new `packages/invites` workspace package (`@solenne/invites`). `PendingInviteView` is parameterized as `PendingInviteView<TInviteId = string>` for cross-platform use. `apps/web/src/lib/invites.ts` collapsed to a re-export shim. Verified with `pnpm --filter @solenne/web typecheck` and `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-10 - Extracted the typed analytics event contract into new `packages/analytics` workspace package (`@solenne/analytics`) so web and mobile share event names and payload shapes while keeping platform-specific PostHog clients separate. Verified with `pnpm --filter @solenne/web typecheck` and `pnpm --filter @solenne/mobile typecheck`.
Completed: 2026-05-12 - Added the runtime-neutral `@solenne/items` workspace package for item type order/labels/normalization, planning item type options, calendar legend type order, primary item date/date label helpers, relative inbox labels, and inbox section grouping. Updated web inbox/date/type shims and mobile inbox/calendar/type badge helpers to consume the shared package while keeping DOM, Tailwind, React, and native color styling in app-local modules. Verified with `pnpm exec vitest run --config packages/items/vitest.config.ts`, `pnpm --filter @solenne/web exec vitest run src/components/routes/inbox/inboxSections.test.ts src/components/routes/inbox/inboxDisplay.test.ts src/components/routes/inbox/tourDemoData.test.ts`, `pnpm --filter @solenne/web typecheck`, and `pnpm --filter @solenne/mobile typecheck`.

Acceptance criteria:

- Web tests continue to pass after extraction.
- Mobile can import shared logic without pulling browser-only dependencies.

### M14: Testing

- [x] Add unit tests for shared calendar helpers.
- [ ] Add unit tests for inbox grouping helpers.
- [ ] Add unit tests for auth redirect and invite parsing.
- [ ] Add unit tests for planning validation.
- [ ] Add native component/screen tests where practical.
- [ ] Add an E2E smoke path using Detox, Maestro, or a documented equivalent.
- [ ] Cover sign in, onboarding, inbox candidate approval, item create/edit, calendar open, email detail, and settings toggle in smoke tests.

Completed: 2026-05-08 - Kept the existing web calendar model unit tests covering grouping, visible ranges, month grids, and offset ranges passing through the new shared `@solenne/calendar` helpers. Verified with `pnpm --filter @solenne/web exec vitest run src/components/routes/calendar/calendarModel.test.ts`.
Left out: Mobile-native screen/component tests and smoke coverage remain deferred.
Follow-up: Move or duplicate the calendar helper tests into package-level test coverage if shared packages get their own test script.

Acceptance criteria:

- CI can run mobile typecheck and unit tests.
- A documented local smoke command exists for the critical mobile flow.

### M15: Release Readiness

- [x] Configure Expo app identifiers.
- [x] Add app icon and splash screen matching Solenne branding.
- [x] Configure fonts and startup loading behavior.
- [x] Configure EAS build profiles.
- [x] Add App Store and Play Store internal testing metadata checklist.
- [x] Add privacy and terms links to existing marketing URLs.
- [x] Add crash/error reporting path.
- [x] Document release, rollback, and update procedures.

Progress: 2026-05-13 - Added Expo-facing mobile icon/adaptive icon/splash assets from the Solenne brand mark, set native version/build identifiers, configured EAS development/preview/production build profiles, documented internal store metadata, release, smoke, and rollback procedures, and added a sanitized app-level render error boundary that reports through the existing PostHog exception path. Kept OTA updates out of scope for the first internal release. Verified with `pnpm --filter @solenne/mobile typecheck`, `pnpm --filter @solenne/mobile lint`, `pnpm check:react-singleton`, and `pnpm --filter @solenne/mobile exec expo config --type public`.
Progress: 2026-05-21 - Added EAS Update support with `expo-updates`, fingerprint runtime versions, preview/production update channels, checked-in iOS updates config, and the release-runbook OTA publish/rollback procedure.
Left out: Internal iOS/Android build installation and physical-device parity smoke testing still need to run before M15 acceptance criteria are complete.
Follow-up: Run preview EAS builds for iOS and Android, install them on internal test devices, and execute the archived smoke flow in `docs/old/mobile-release.md`.

Acceptance criteria:

- Internal iOS and Android builds can be installed.
- The complete parity smoke flow passes on internal builds.

## Recommended Build Order

1. Foundation: M00, M01, M02, M03, M04.
2. Household access: M05.
3. Core value loop: M06, M07, M08.
4. Review/history/admin: M09, M10.
5. Polish and release systems: M11, M12, M13, M14, M15.

## Known High-Risk Areas

- Auth redirects and deep links across email verification, Google auth, and invite acceptance.
- Secure token persistence compatibility with Convex Auth.
- HTML email rendering in React Native.
- Native date/time editing parity with web date semantics.
- Product tour parity without DOM anchors is intentionally deferred.
- Shared logic extraction without introducing browser dependencies into mobile.
