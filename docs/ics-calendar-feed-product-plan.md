# ICS Calendar Subscribe Feed — Product Plan

## Summary

A per-member, read-only ICS feed URL that lets household members subscribe to their Solenne calendar from Google Calendar, Apple Calendar, or Outlook. Solenne events then appear alongside work meetings and personal calendars — where the second parent already lives.

This is the classic ask of every product in this category, and it directly serves the strategy's core principle: don't ask the household to adopt and maintain yet another system. The default operator uses Solenne daily; the partner may not. The feed meets the partner inside the calendar they already check, with zero habit change.

## Goals

- One-tap subscribe (webcal://) from settings, per member.
- Solenne events and dated items visible in external calendars, updating automatically as items change.
- Safe-by-default: per-member secret URLs, revocable and regenerable, dead on household departure.

## Non-Goals

- Two-way sync (external edits flowing into Solenne) — a different, much larger project.
- Pushing Solenne items into a calendar via provider APIs (Google Calendar API write). Subscription feeds are provider-neutral and maintenance-free.
- Per-kid or filtered feeds in v1 (one feed = the household's plan; see Open Questions).
- Real-time freshness guarantees — subscription feeds are polled by providers on their own schedule (see Freshness).

## User Stories

- As the partner who lives in Google Calendar, I subscribe once and every school event Solenne captures shows up in my week view automatically.
- As the operator, I add my Solenne feed to my iPhone calendar so events appear in the same place as everything else.
- As a member leaving a shared household, my feed stops working the moment I'm removed.
- As a user who pasted the URL somewhere regrettable, I tap **Regenerate** and the old URL is dead.

## UX

### Settings → Connections (mobile `settings/connections.tsx` + web equivalent)

New "Subscribe in your calendar" section:

- **Subscribe on this device** button → opens `webcal://…` (iOS/macOS hand this straight to Calendar; Android/desktop fall back to copy).
- **Copy feed URL** with the URL partially masked until copied.
- Collapsible per-provider instructions (Google: "Other calendars → From URL"; Apple: "File → New Calendar Subscription" / Settings → Accounts; Outlook: "Add calendar → Subscribe from web").
- A one-line freshness expectation: "Google refreshes subscribed calendars every few hours — changes are not instant."
- **Regenerate link** (destructive-styled, confirm dialog: "Anyone using the old link will stop receiving updates").
- Include-toggle: **"Include tasks and deadlines as all-day entries"** (default off; events/pickups only). Stored per feed token.

### What appears in the external calendar

- Items with `startAt` (events, pickups with times): timed VEVENTs with title, location, and end time (fallback: start + 1h when `endAt` is absent; all-day when `allDay`).
- If the include-toggle is on: items with only `dueAt` become all-day VEVENTs on the due date, title-prefixed "Due: …".
- Event description: item summary (if present) + a deep link to the item in the web app. Never `evidenceText` or source email content — external calendar providers store feed contents on their servers; keep the payload to plan-level data.
- Dismissed/done items simply drop out of the feed on next poll.
- Window: 30 days past → 400 days future (bounded payload, covers a school year).

## Data Model (convex/schema.ts)

```ts
calendarFeedTokens: defineTable({
  householdId: v.id("households"),
  userId: v.id("users"),
  token: v.string(),                    // crypto.randomUUID()
  includeUndatedDue: v.boolean(),       // the tasks/deadlines toggle
  revokedAt: v.optional(v.number()),
  lastFetchedAt: v.optional(v.number()),
  fetchCount: v.number(),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_token", ["token"])
  .index("by_userId_and_householdId", ["userId", "householdId"]),
```

New table only, no backfill. One active token per (user, household); regenerate = revoke old row + insert new (audit trail preserved).

## Backend

### HTTP endpoint (convex/http.ts)

New route alongside the existing webhooks:

```
GET /calendar/:token.ics    → http action
```

- Look up token (`by_token`); revoked/unknown → 404 with an empty body (no distinction leaked).
- Verify the owning user is still an **active** member of the household (`householdMembers` status check) — this makes departure revocation automatic even if explicit revocation is missed.
- Query items via existing indexes (`by_householdId_and_status_and_startAt`, plus the dueAt variant when the toggle is on), bounded to the window.
- Serialize to ICS, respond `200 text/calendar; charset=utf-8` with `Cache-Control: private, max-age=3600`.
- Fire-and-forget: bump `lastFetchedAt`/`fetchCount` via `ctx.runMutation` (never block the response on it).

### ICS generation

A small pure serializer — proposed home: extend `packages/calendar` (currently pure date utilities) with an `ics.ts` module, keeping it runtime-neutral and unit-testable without Convex.

Correctness details that matter for provider compatibility:

- `UID`: stable per item — `{item._id}@solenne.app`. Stable UIDs are what make edits show as *updates* rather than duplicate events.
- `SEQUENCE`: derive from `updatedAt` (e.g. seconds since epoch) so providers accept updates.
- `DTSTART`/`DTEND` in UTC (`Z` suffix) for timed events — sidesteps VTIMEZONE emission entirely; providers localize.
- All-day events as `VALUE=DATE`, computing the date key in the **household timezone**.
- `DTSTAMP` required on every VEVENT; `X-WR-CALNAME: Solenne — {household name}`.
- Line folding at 75 octets and text escaping (commas, semicolons, newlines) — the fiddly part; cover with fixture tests against real Google/Apple import behavior.
- Why VEVENT and not VTODO for due items: Google Calendar ignores VTODO entirely; all-day VEVENTs are the pragmatic cross-provider representation.

### Functions (`calendar_feeds.ts`)

- `getOrCreateFeedToken` (mutation, member-gated) — returns the URL for settings.
- `regenerate` (mutation) — revoke + reissue.
- `setIncludeUndatedDue` (mutation).
- `getFeedStatus` (query) — masked URL, `lastFetchedAt` ("Last synced by your calendar app 2h ago" is great reassurance UI).
- Member-removal hook: revoke tokens on deactivation in `household_members.ts` (belt-and-braces with the active-member check in the HTTP action).

## Freshness (and setting expectations)

Subscription feeds are pull-based: Google refreshes roughly every 3–24h (not user-controllable), Apple per-device setting (15 min–weekly), Outlook a few hours. This is inherent to the mechanism, not a Solenne defect — but users will perceive "I changed the time and Google still shows the old one" as a bug. Mitigations: the expectation line in settings, `lastFetchedAt` surfaced as "last synced", and support copy. In-app calendar remains the source of truth for "right now".

## Security & Privacy

- The URL is a bearer credential. Mitigations: 122-bit random token, per-member (blast radius = one user's view of one household), regenerate UI, masked display, automatic death on membership end.
- Feed contents live on Google/Apple servers once subscribed — the projection excludes evidence text and source email data by design (plan-level data only: title, time, location, summary).
- No auth cookies involved; the endpoint is side-effect-free (GET, read-only).
- Custom domain: the feed URL is long-lived once pasted into providers, so ship on the final production domain from day one (`.convex.site` URLs would break for every subscriber if migrated later — same custom-domain dependency already noted for the RevenueCat webhook).

## Backward Compatibility

- Purely additive: new table, new module, new HTTP route, new settings section. No existing behavior changes.

## Rollout Phases

1. **Phase 1 — core feed**: serializer + fixture tests, HTTP route, token functions, settings section with copy/subscribe/regenerate. Validate by subscribing real Google + Apple accounts against dev.
2. **Phase 2 — polish**: include-due toggle, `lastFetchedAt` status line, per-provider instruction sheets, deep links in descriptions.
3. **Phase 3 (exploratory)**: per-kid feeds (pairs with kid tags), member-filtered feeds ("only items I own").

## Metrics

- % of households with ≥1 active feed token; % with ≥2 (the partner-adoption signal — this feature exists for the second subscriber).
- `fetchCount`/`lastFetchedAt` distribution (are providers actually polling — proxy for retained subscriptions).
- Regeneration events (leak-response usage, expect ~0).

## Risks & Open Questions

- **Staleness perception** is the #1 support risk — mitigations above; monitor support signals after launch.
- **Provider quirks**: Google is strict about folding/escaping; Apple tolerates more. Fixture tests + manual subscribe verification on both before launch, and a validator pass (e.g. icalendar.org validator) in CI for the serializer output.
- **Feed size**: a school-year window for an active household is a few hundred VEVENTs — trivial. The status/date indexes keep the query bounded; no pagination needed.
- **One feed per household vs. filtered feeds**: v1 ships the whole-household plan (matches the shared-plan thesis). Per-kid/per-owner filters are cheap follow-ons once tokens carry filter config — resist adding config before demand is demonstrated.
