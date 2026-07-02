# Caregiver Handoff Link — Product Plan

## Summary

A read-only, expiring web link that shows a caregiver — grandparent, sitter, co-parent's visitor, neighbor doing pickup — exactly what they need for a specific day or short range: the schedule, pickups, bring items, and a note from the parent. No account, no login, no app install.

The receiving user is someone who will never sign up. The design target is "a grandparent opening a link on an old iPad": one page, large text, zero interaction required beyond scrolling. Because the page is served live from Convex, it's always current — if the recital time changes after the link was sent, Nana sees the new time. That's the differentiating property over the status quo (a texted screenshot or a paper note, both stale the moment something changes).

## Goals

- Hand off a day to a non-user in under 30 seconds, from the calendar.
- The shared view is always current — no re-sending after plan changes.
- Strict, legible privacy boundary: the caregiver sees the plan, never the household's emails, history, or member details.
- A lightweight growth loop: every share puts Solenne in front of another family.

## Non-Goals

- Caregiver accounts, caregiver editing, or check-off ability (v1 is strictly read-only).
- Recurring/standing shares ("every Tuesday") — create per occasion in v1.
- Push/SMS delivery — the parent shares the URL through whatever channel they already use.
- Localization beyond the household's existing date-format preference.

## User Stories

- As a parent, I'm on Thursday in the calendar, tap **Share this day**, and AirDrop/WhatsApp the link to my mother-in-law.
- As a grandparent, I open the link and see Thursday: school pickup 3:15, swim kit needed, dinner note. I check it again at 3pm and it's still right.
- As a parent, the school moves pickup to 3:30; I edit the item in Solenne and do nothing else — the link Nana has already shows 3:30.
- As a parent, the weekend is over; the link has expired and shows a friendly "this handoff has ended" page.

## UX

### Creating a share (mobile-first)

- Entry point 1: calendar day view → **Share this day** action.
- Entry point 2: settings → Household → "Handoff links" (create with a date range, see/revoke active links).
- Create sheet, three fields, all prefilled:
  - **Dates**: default = the day in view; range picker capped at 7 days.
  - **For** (optional label, e.g. "Nana" — shown on the page as "Prepared for Nana").
  - **Note** (optional free text, e.g. "Snacks in the blue cupboard. Call Alex if anything: 07…"). This is the parent's voice on the page; it matters more than it looks.
- Tapping **Create & share** opens the native share sheet with the URL and a short message.
- Expiry: automatic, end of the last shared day + 24h (household timezone). No manual expiry setting in v1 — one less decision.

### The handoff page (unauthenticated web, `apps/web` public route `/handoff/$token`)

- Header: household name (first names style, e.g. "The Lees"), date(s), "Prepared for Nana", and the parent's note in a highlighted card at the top.
- Per day, in time order:
  - **Events** with start–end time and location (`location` field already exists on items).
  - **Pickups** and **bring** items called out with distinct icons — these are the caregiver-critical types.
  - Tasks/deadlines due that day listed last, de-emphasized.
  - Kid tags, if configured (see kid-tags plan), render as name chips — "Pickup 3:15 — Maya".
- Owner names shown as first name only ("Alex has pickup").
- Live-updating (Convex reactive query) with a subtle "Updated just now" indicator — this is the feature's magic moment, make it visible.
- Large type, high contrast, no interactive elements except a collapsible note. Works with no JS-framework familiarity assumed of the reader.
- Footer: "Kept up to date with Solenne" linking to the marketing site (growth loop; tasteful, small).
- Expired/revoked: friendly static message, no data, no household name.

### Managing shares

- Settings → Household → "Handoff links": list of active links (label, range, created by, view count), each with **Revoke**. Revocation is immediate.

## Data Model (convex/schema.ts)

```ts
handoffLinks: defineTable({
  householdId: v.id("households"),
  createdByUserId: v.id("users"),
  token: v.string(),                 // crypto.randomUUID(), same pattern as invites
  label: v.optional(v.string()),     // "Nana"
  note: v.optional(v.string()),
  startDate: v.string(),             // local date key "YYYY-MM-DD" in household tz
  endDate: v.string(),
  expiresAt: v.number(),
  revokedAt: v.optional(v.number()),
  viewCount: v.number(),
  lastViewedAt: v.optional(v.number()),
  createdAt: v.number(),
})
  .index("by_token", ["token"])
  .index("by_householdId", ["householdId"]),
```

New table only — no changes to existing tables, no backfill.

## Backend

New `handoffs.ts`:

- `create` (mutation, member-gated): validates range ≤ 7 days, computes `expiresAt` from household timezone, generates token.
- `revoke` (mutation, member-gated).
- `listForHousehold` (query, member-gated).
- `getHandoffView` (**public query**, keyed by token): the only unauthenticated read. Returns a deliberately sanitized payload:
  - household display name, label, note, date range;
  - for each day: items with `status` in `new`/`active` whose `visiblePrimaryDateAt`/`startAt`/`dueAt` falls in the day (household tz), projected to: type, title, start/end, allDay, location, kid name, owner **first name only**;
  - explicitly excluded: item summaries' `evidenceText`, message/source references, member emails/user IDs, item IDs (return opaque per-day arrays), anything billing/settings related.
  - Expired/revoked/unknown token → uniform `null` (no distinction leaked between "never existed" and "revoked").
- View counting: a separate public mutation `recordView(token)` fired once per page load; never block rendering on it.

Security posture:

- Token is a 122-bit random UUID in the URL — same bearer-token model as `invites.token`, which is the established pattern in this codebase. Not enumerable; treat possession as authorization.
- Rate limiting on the public query is unnecessary for v1 (no enumeration surface, no expensive work), but the payload must stay cheap: bounded to ≤ 7 days of items.
- Revocation on member removal: when the creating member leaves the household, their active links are revoked (hook into the member-removal path in `household_members.ts`).

## Web App Routing Note

`apps/web` currently serves only authed routes (`routes/_auth`). The handoff page is the app's first public route — it must render with no auth provider redirect and stay outside the signed-in shell. Bundle-wise it should be a lean route (no app shell import) so it loads fast on old devices.

## Backward Compatibility

- Purely additive: new table, new module, one new public route. No existing surface or function changes.
- Kid tags integration is soft: the page renders identically minus chips when the household has no kids configured.

## Rollout Phases

1. **Phase 1 — core**: table, `handoffs.ts`, public page, settings management list, share entry from settings.
2. **Phase 2 — calendar entry point**: "Share this day" from the mobile day view (the natural habitat), share-sheet copy polish.
3. **Phase 3 — polish**: view-count surfacing ("Nana viewed 2×"), live-update indicator animation, marketing-site landing for the footer link.

## Metrics

- Handoff links created per WAU household (adoption).
- Views per link, and % of links viewed at least once (did it actually get used).
- Repeat creation rate (the habit signal — households that create a second link within 30 days).
- Footer click-through to marketing (growth loop, expectations low).

## Risks & Open Questions

- **Privacy of kid names + schedule behind a bearer URL**: this is real data behind an unguessable-but-shareable link. Mitigations: short default expiry, 7-day range cap, revocation UI, no historical data, and the sanitized projection. The privacy policy needs a section on shared links.
- **Live query cost**: each open page holds a Convex subscription. Bounded payload and short link lifetimes keep this negligible at current scale; revisit if links are ever long-lived.
- **Timezone edges**: date-key computation must use the household timezone (`households.timezone`) end-to-end; the viewer's device timezone is irrelevant and must not shift days. Test around DST boundaries.
- **Should the caregiver see completed items?** v1 says no (only `new`/`active`) — an item checked off mid-day silently disappears from the page. Counter-argument: "already done" is useful caregiver info. Revisit with real feedback; if added, render as struck-through rather than removed.
