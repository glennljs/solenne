# Home-Screen Widget ("Today Glance") — Product Plan

## Summary

Ship an iOS home-screen widget that answers the 7am question — *"what do I need to know right now?"* — without opening the app: today's events and due items for the household, with the inbox actionable count as a secondary signal. Every element deep-links into the relevant screen.

The product gap audit (`docs/product-gap-audit-2026-07-02.md` §5) calls this out directly: a "today" widget is a daily-retention machine and probably the highest-leverage platform gap. The household's plan lives in Solenne; a widget puts a live slice of that plan on the surface parents look at dozens of times a day, reinforcing "the plan is always current" without adding a single notification — consistent with the anti-noise philosophy.

Built on the official `expo-widgets` package (stable since Expo SDK 56): widgets are authored in TSX with `@expo/ui/swift-ui` components, so there is no Swift code, no custom native module, and no third-party plugin dependency. The app pushes widget content; the widget never fetches on its own.

## Goals

- Make the day's plan glanceable from the home screen: events in time order, then due/overdue items.
- Reinforce daily retention: a tap-through surface that pulls users into inbox/calendar at natural moments.
- Never show confidently-wrong data: correct midnight rollover in the household timezone, honest stale states.
- Keep the whole feature additive: one new Convex query, zero schema changes, zero new tables in Phase 1.

## Non-Goals

- Android widgets (official `expo-widgets` is iOS-only; see Phase 3 note).
- Widget-side interactivity (mark done / snooze from the widget) in v1.
- Per-item calendar deep links (none exist in the app today; don't invent one for the widget).
- Any workload/ownership comparison display — the shared-not-comparative rule from the product strategy applies to the widget verbatim.
- Quick-capture buttons on the widget (considered as an alternative concept; deferred).

## User Stories

- As a parent making breakfast, I glance at my phone and see "8:45 School drop-off · 15:00 Dentist · ⚑ Pay camp fee" without unlocking anything beyond the home screen.
- As the second parent, the widget shows me the same household plan my partner sees, so the plan — not a person — is the source of truth.
- As a reviewing parent, the inbox count pill tells me three new items need review; tapping it lands me in the Inbox.
- As a user on a quiet day, the widget says "Nothing scheduled today" — and I trust that, because Solenne doesn't cry wolf.
- As someone who signed out, my household's schedule is no longer visible on my home screen.

## UX

### Widget families

- **Small (`systemSmall`)**: next upcoming event (time + title), due-today count, inbox badge. The whole surface is one tap target → `/inbox`.
- **Medium (`systemMedium`)**: header row (date · household name · inbox count pill) above 3–4 content rows — timed events first in start order, then due/overdue items marked ⚑. Task rows tap to `/inbox?itemId={id}` (the same item-focus contract push routing already uses); event rows tap to `/calendar`; the inbox pill taps to `/inbox`.
- **Large (`systemLarge`)** *(Phase 2)*: the full day list, closer to the Day agenda.
- **Lock screen (`accessoryRectangular` / `accessoryCircular`)** *(Phase 2)*: next event, and inbox count respectively. Near-free: the same component branches on `environment.widgetFamily`.

### States

- **Normal**: today's items, rolling to "Next up" as event times pass.
- **Quiet day**: "Nothing scheduled today ☀" — an intentional trust-building state, not an error.
- **Stale** (app hasn't synced past the data horizon): "Open Solenne to refresh" instead of guessing.
- **Signed out**: clean "Sign in to Solenne" placeholder (also what App Store reviewers see pre-login).

### Product rules

- Shared framing only: the widget shows the household's day, never who-did-what tallies.
- Ownership is shown neutrally — "(you)" or an initial chip — only where it aids the glance.
- Item titles are marked privacy-sensitive so iOS redacts them on the locked lock screen; Phase 2 adds an explicit "Show item titles on widget" toggle (off → counts-only payload, decided server-side so the preference is enforced at the source).

## Data & Technical Approach

### Tooling

Official `expo-widgets` (Expo SDK package; alpha in SDK 55, stable since SDK 56 — see Phase 0). Widgets are TSX components using `@expo/ui/swift-ui` primitives with the `'widget'` directive, registered via `createWidget('SolenneToday', Component)`. The config plugin in `apps/mobile/app.json` declares the widget (name, displayName, description, supported families); the extension bundle id defaults to `<app-id>.ExpoWidgetsTarget` and the App Group to `group.<app-id>`, both managed by the plugin and EAS credentials. Requires a development build (already our workflow). Docs: https://docs.expo.dev/versions/latest/sdk/widgets/

### Update model — app-driven end to end

The widget cannot fetch data itself; the app pushes content via `Widget.updateTimeline(entries)` / `Widget.updateSnapshot(props)`.

- A `useWidgetSync` hook mounted in the authenticated layout (alongside push registration) subscribes to a new `api.widget.getTodaySnapshot` Convex query. Because Convex queries are live subscriptions, any change — including a partner's edit while the app is foregrounded or recently active — re-fires the hook, which recomputes and calls `updateTimeline`. The widget is fresh within seconds at zero extra backend cost. The hook also re-syncs on `AppState` → `active`.
- **Midnight rollover is solved with timeline entries.** From one payload (today + tomorrow, capped at ≤8 events and ≤8 due items per day, plus the household IANA timezone), the hook emits entries at: now; each remaining event start/end today (so "Next up" advances on its own); and local midnight in the household timezone, rendering tomorrow's data as the new today. This prevents the worst widget failure — yesterday's schedule confidently presented as today.
- **Staleness honesty.** The payload carries `generatedAt`; past end-of-tomorrow the timeline degrades to the "Open Solenne to refresh" state. Silent push as a freshness mechanism was evaluated and rejected — iOS budgets content-available pushes into unreliability, and a mechanism that mostly works is worse than an honest stale state. If telemetry shows the partner-edits-overnight gap actually hurts, revisit as a best-effort nudge only, never load-bearing.

### Backend (additive only)

- New `convex/widget.ts` with one query, `getTodaySnapshot({ householdId })`, gated by the existing `requireHouseholdMemberForQuery` helper (`convex/lib/helpers.ts`). Assembly uses existing infrastructure only:
  - `getSafeTimezone` / `getStartOfLocalDay` / `getEndOfLocalDay` from `convex/lib/localDay.ts` for today/tomorrow bounds.
  - Events via the existing `items` index `by_householdId_and_status_and_startAt`; due/overdue via `by_householdId_and_status_and_dueAt` (including past-due), matching the all-day due-boundary semantics used in `convex/inbox.ts`. Take-bounded reads per Convex guidelines.
  - Inbox counts: extract the badge computation from `inbox.getActionableBadgeCount` into a shared helper consumed by both, with a vitest parity test so the refactor is provably behavior-identical.
- **No new tables, no HTTP endpoint, no token model.** (An earlier draft designed a `widgetTokens` + `GET /widget/today` surface to let a native widget fetch; the expo-widgets update model makes that impossible and unnecessary.)

### Deep links

Widget tap targets use expo-widgets' interaction/URL APIs into expo-router routes over the existing `solenne://` scheme, mirroring the validated path grammar in `apps/mobile/src/notifications/pushNotificationRouting.ts` (`/inbox`, `/inbox?itemId=…`, `/calendar`). Implementation must verify cold-start scheme links land signed-out users on `/sign-in` cleanly.

### Sign-out clearing

Household data lingering on a home screen after sign-out is a privacy defect. `useMobileSignOut` (and the auth-lost path) call `updateSnapshot` with the signed-out placeholder props before navigating away.

## Backward Compatibility

- Entirely additive: one new Convex query; no schema changes; no changes to existing function signatures. The `getActionableBadgeCount` refactor is guarded by a parity test.
- Phase 0 (SDK upgrade) and the widget extension both change the fingerprint runtimeVersion, so each ships as a store release — OTA updates cannot deliver them, and post-widget OTAs won't reach pre-widget binaries. Sequence update channels accordingly.
- Old app versions are unaffected; the widget only exists in new binaries.

## Rollout Phases

0. **Phase 0 — Expo SDK 55 → 57 upgrade** (prerequisite). expo-widgets is alpha on SDK 55 and stable from 56; SDK 57 keeps React at 19.2, so no React-singleton churn. This is its own regression pass under the zero-regression rule: `pnpm check:react-singleton`, typechecks, and a full manual smoke of the four tabs, auth, push routing, and purchases before any widget code. If the upgrade uncovers breakage, it pauses the widget — not the app.
1. **Phase 1 — smallest shippable**: expo-widgets config + one TSX widget component rendering `systemSmall` and `systemMedium`; `widget.getTodaySnapshot` + shared badge helper + parity vitest; `useWidgetSync` with midnight-rollover timeline entries; deep links; sign-out clearing; EAS build/provisioning for the extension target.
2. **Phase 2 — more surfaces + polish**: `systemLarge`; lock-screen accessory families; stale-state refinement; "Show item titles on widget" privacy toggle (counts-only payload decided server-side in `getTodaySnapshot`).
3. **Phase 3 — later bets**: Live Activities for day-of logistics (pickup countdown — same package via `createLiveActivity`, optional APNs push updates); widget interactivity (mark done via the interaction listener) once the read path is trusted; Android as a separate effort reusing `getTodaySnapshot` (e.g. `react-native-android-widget` or a Glance target) when Android demand justifies it.

## Metrics

- Widget installs / MAU (adoption).
- Day-7 retention of widget-installers vs non-installers (the "retention machine" claim, via PostHog).
- Widget-tap sessions per WAU (does the widget actually pull people in?).
- Staleness distribution: age of `generatedAt` at next app foreground (decides whether Phase 3 freshness work is warranted).

## Risks & Open Questions

- **Phase 0 is the schedule risk, not the widget.** RN 0.83 → 0.86 across reanimated 4, bottom-sheet, RevenueCat, and NativeTabs — `expo-router/unstable-native-tabs` is an unstable API; verify it survived SDK 56/57 before committing to the upgrade path.
- **Expo UI component coverage.** `@expo/ui/swift-ui` is young; the medium layout must stay within what it renders well. Prototype the medium widget first in Phase 1, before polish.
- **Freshness ceiling.** With app-driven updates only, a partner's late-night change won't appear until the phone next opens the app. Mitigated by midnight rollover + honest stale states; measure before engineering more.
- **Priority tension.** The gap audit ranks recurrence and per-item reminders above the widget. Building the widget first is a deliberate retention bet — this plan records that so it's a choice, not drift.
