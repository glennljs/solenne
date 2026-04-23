# Cockpit Landing Page — "At a Glance" Dashboard Redesign

## Context

Solenne is a household coordination app that ingests emails and AI-extracts actionable items (tasks, events, deadlines, payments, etc.) for dual-income families. The current dashboard is a flat list of upcoming items with a greeting — it doesn't surface urgency, ownership, changes, or any computed insights. The goal is to transform it into a "cockpit" that answers the 7am question: **"What do I need to know right now?"**

---

## Information Hierarchy (Priority Order)

1. **What's overdue/urgent?** — Red warning lights
2. **What does today look like?** — AI-style daily briefing (3 bullet summary)
3. **Who's doing what?** — Workload balance between partners
4. **What's the week ahead?** — 7-day strip with item dots
5. **What changed since I last looked?** — Change diff
6. **Smart nudges** — Unassigned items, items needing review, nudges
7. **Is everything connected?** — Email source health

---

## Layout

### Mobile (single column)
```
[Greeting + Date]
[Urgent Banner]              ← only if overdue items exist
[Daily Briefing Card]        ← computed 3-line summary
[Week Strip]                 ← 7-day horizontal strip
[Workload Balance Meter]     ← split bar with partner names
[What Changed]               ← collapsible, shows count badge
[Smart Nudges]               ← actionable suggestions
[Active Items List]          ← existing items, enhanced with quick actions
[Source Health Footer]       ← subtle status pills
```

### Desktop (2-column grid at `md:`)
```
+-------------------------------+-------------------------------+
| Greeting + Date + Members                    Source Health     |
+-------------------------------+-------------------------------+
| Urgent Banner (full width, col-span-2)                        |
+-------------------------------+-------------------------------+
| Daily Briefing Card           | Workload Meter + Smart Nudges |
+-------------------------------+-------------------------------+
| Week Strip (full width, col-span-2)                           |
+-------------------------------+-------------------------------+
| Today Timeline                | What Changed Since Last Visit |
+-------------------------------+-------------------------------+
| Active Items (full width, col-span-2)                         |
+---------------------------------------------------------------+
```

Grid: `grid grid-cols-1 md:grid-cols-2 gap-4` with `md:col-span-2` for full-width sections.

---

## New Components

All under `apps/web/src/components/routes/dashboard/cockpit/`

### 1. `UrgentBanner.tsx`
- Full-width red-orange banner, only renders when overdue items > 0
- Shows count ("3 items overdue") with "View all" link
- Uses brand accent with high contrast

### 2. `DailyBriefing.tsx`
- **No LLM needed** — deterministic template logic that reads like AI prose
- Picks top 3 most important things from: items due today, items needing review, recently updated items, unassigned items
- Renders as numbered natural-language bullets: "School form for [title] is due at 3pm"
- Warm card style, Outfit headings

### 3. `WorkloadMeter.tsx`
- Horizontal CSS split bar showing active items per partner
- Partner initials/names on each side, colored with existing `MEMBER_COLORS`
- Pure CSS (flex with percentage widths), no chart library
- When solo, shows "Invite partner" prompt instead

### 4. `WeekStrip.tsx`
- 7 equal columns (Mon-Sun), today highlighted in brand orange
- Each day shows: abbreviation, date number, colored dots for items on that day
- Tapping a day filters the items list below
- Horizontal scroll on very small screens

### 5. `TodayTimeline.tsx`
- Vertical timeline of today's events/deadlines in chronological order
- Time on left (IBM Plex Mono), title on right, type-colored dot connectors
- Compact — only items with a time, not all-day items

### 6. `ChangesSinceLastVisit.tsx`
- Uses user's `lastSeenAt` to compute what's new
- Grouped: "New items", "Completed", "Due dates changed", "Assigned to you"
- Collapsed by default with count badge; tap to expand
- Each entry: item title + event type + relative time

### 7. `SmartNudges.tsx`
- Computed actionable suggestions:
  - "2 items are unassigned" → Assign button
  - "School form is due tomorrow, still marked 'new'" → Start button
  - "3 items need your review" → Review button
  - "No email connected" → Connect button
- Each nudge has icon + text + action button
- Dismissible per-nudge (localStorage)

### 8. `SourceHealthIndicator.tsx`
- Compact row of pills: source label + status dot (green/amber/red)
- "Last synced 5 min ago" in mono text
- Subtle, sits in header area (desktop) or footer (mobile)

### 9. `ItemCard.tsx` (extracted from `ItemsList.tsx`)
- Existing card design, refactored into own component
- Adds quick action buttons on hover (desktop) / tap expand (mobile):
  - Checkmark → mark done
  - User icon → assign to partner
  - Clock → snooze (tomorrow / next week / pick date)

---

## Backend Changes

### New file: `convex/dashboard.ts`

#### `getCockpitSummary` (query)
Single query that returns all aggregated dashboard data:
- `overdue`: items past due
- `today`: items due today
- `week`: items due this week (7 days)
- `needsReview`: items with `needsReview === true`
- `unassigned`: items with no `ownerUserId`
- `workload`: `Record<userId, count>` of active items per member
- `typeBreakdown`: `Record<type, count>`
- `recentlyCompleted`: count completed in last 7 days
- `totalActive`: total non-done/non-dismissed count
- All computed from a single `.take(500)` on the items table

#### `getRecentChanges` (query)
- Takes `householdId` + `since` timestamp
- Returns itemEvents after `since`, enriched with item titles
- Max 50 events, ordered desc

#### `getSourceHealth` (query)
- Returns connected sources with status, label, lastSyncedAt, lastError

#### `updateLastSeen` (mutation)
- Patches current user's `lastSeenAt` to `Date.now()`
- Called on dashboard mount (with 5s delay so brief visits don't reset)

### Additions to `convex/items.ts`

#### `markDone` (mutation)
- Patches item status to "done", sets `completedAt`, creates itemEvent

#### `assignItem` (mutation)
- Patches `ownerUserId`, creates itemEvent type "assigned"

#### `snoozeItem` (mutation)
- Patches `dueAt`, creates itemEvent type "dueDateChanged"

### Schema change: `convex/schema.ts`
- Add index `by_householdId` on `itemEvents` table (if not exists) for efficient recent changes query

---

## Key Design Decisions

| Decision | Rationale |
|---|---|
| **No LLM for daily briefing** | Deterministic templates avoid latency/cost. Reads like AI prose but is computed. LLM can be added later. |
| **No chart library** | CSS-only bars and dots. Avoids new dependency for v1. Add recharts later if needed. |
| **Single `getCockpitSummary` query** | One reactive query = one re-render on changes. Multiple queries = independent re-renders + more complexity. 500 items ceiling makes this fast. |
| **`lastSeenAt` for change tracking** | Simple, uses existing user field. 5s delay on update prevents resetting on accidental opens. |
| **No new DB tables** | Everything computed from existing items/itemEvents/sources. No pre-computed aggregates needed at this scale. |

---

## Implementation Order

### Phase 1: Backend
1. Create `convex/dashboard.ts` with `getCockpitSummary`, `getRecentChanges`, `getSourceHealth`, `updateLastSeen`
2. Add `markDone`, `assignItem`, `snoozeItem` to `convex/items.ts`
3. Add any needed indexes to `convex/schema.ts`

### Phase 2: Core Widgets (highest visual impact)
4. Create cockpit directory and `UrgentBanner.tsx`
5. Build `DailyBriefing.tsx`
6. Build `WorkloadMeter.tsx`
7. Build `WeekStrip.tsx`

### Phase 3: Secondary Widgets
8. Build `TodayTimeline.tsx`
9. Build `ChangesSinceLastVisit.tsx`
10. Build `SmartNudges.tsx`
11. Build `SourceHealthIndicator.tsx`

### Phase 4: Integration & Polish
12. Extract `ItemCard.tsx` from `ItemsList.tsx`, add quick actions
13. Build cockpit orchestrator layout in `dashboard.tsx`
14. Wire up all mutations for quick actions
15. Responsive polish + subtle entrance animations

---

## Critical Files to Modify
- `convex/schema.ts` — new indexes
- `convex/items.ts` — quick action mutations
- `apps/web/src/routes/_auth/_layout/dashboard.tsx` — new layout orchestrator
- `apps/web/src/components/routes/dashboard/ItemsList.tsx` — extract ItemCard

## New Files to Create
- `convex/dashboard.ts` — all dashboard queries
- `apps/web/src/components/routes/dashboard/cockpit/UrgentBanner.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/DailyBriefing.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/WorkloadMeter.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/WeekStrip.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/TodayTimeline.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/ChangesSinceLastVisit.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/SmartNudges.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/SourceHealthIndicator.tsx`
- `apps/web/src/components/routes/dashboard/cockpit/ItemCard.tsx`

## Verification
1. Run `npx convex dev` — schema deploys with new indexes, queries/mutations register
2. Open `/dashboard` — cockpit renders with real data from Convex
3. Test with 0 items (empty states), 1 item, many items
4. Test with 1 member vs 2 members (workload meter behavior)
5. Test overdue items appear in urgent banner
6. Test quick actions (mark done, assign, snooze) update in real-time
7. Test mobile responsiveness at various breakpoints
8. Verify `lastSeenAt` updates and "changes since" reflects correctly
