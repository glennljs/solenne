# Product Gap Audit — 2026-07-02

## Summary

A full pass over the product surface (mobile screens, web app, Convex backend/schema) looking for missing base features and features lacking expected depth, benchmarked against the categories users will instinctively compare each surface to: the inbox vs todo apps (Todoist, Apple Reminders, Things), the calendar vs Google/Apple Calendar, the emails surface vs a lightweight mail client, Sol vs ChatGPT/Claude, and the household layer vs Cozi/FamilyWall.

The five pending product plans (kid tags, capture detail, ICS feed, share-to-Solenne, caregiver handoff) are all aimed at differentiation. None of them cover the top-ranked gaps below, which are the "silently expected" layer. Risk pattern: shipping wow-features on top of a list that can't repeat, can't be searched, and can't be un-fat-fingered.

Items marked **(planned)** are already covered by an existing product-plan doc. Items marked **(done)** have shipped since the audit.

### Shipped 2026-07-03 — "list ergonomics" slice (undo, snooze, search)

The three highest ROI-per-effort inbox gaps shipped as three additive slices (backend + web + mobile, zero breaking changes):

- **Undo after complete/dismiss** — new `items.restore` (wraps the previously assistant-only `applyRestore`) and `ingestion.restoreCandidate` (dismissed candidates previously had no restore path at all). Every complete/dismiss surface now shows a 5s undo toast: web uses sonner (bottom-right), mobile uses a small module-store toast host that survives the task modal closing. Known edge: undoing a dismiss of a previously-*done* item restores it as `active`.
- **Snooze (Tomorrow / Next week)** — new `items.snooze` mutation; presets computed server-side in the household timezone (helpers extracted to `convex/lib/localDay.ts`). Timed due dates keep their time of day; undated tasks become all-day on the target date; undo restores the exact prior state. Clock quick-action on inbox rows: popover on web, bottom sheet on mobile. Events/done/dismissed can't be snoozed. New `"snoozed"` itemEvents literal.
- **Search (items only)** — new `items.searchByTitle` on the existing `search_title` index. Web: search box beside the assignee filter, results replace the sections. Mobile: search icon in the inbox header opens a full-screen `/search` modal. *Correction to this audit:* email search is **not** "mostly UI work" — the `messages` table has no search index, so it remains open (see §3).

## 1. Items / Inbox — vs Todoist, Apple Reminders, Things

The biggest exposure: the inbox *is* a todo list to users, whatever we call it.

- **No recurring items.** Nothing in the schema or UI supports repetition. The single largest gap for this domain — school admin is intensely rhythmic (swim kit every Tuesday, library books Friday, reading log nightly). Every adjacent app has this; users hit it in week one. Manual re-creation of "PE kit" weekly is exactly the mental load Solenne promises to remove.
- **No per-item reminders.** Only global machinery exists: `reminderHour` + due-tomorrow/due-today/overdue pushes. Users expect "remind me at 7:30am" or "alert 1 hour before" on a specific item. Related: event-type items get no lead-time alert at all beyond the daily digest.
- ~~**No snooze / quick-defer.**~~ **(done 2026-07-03)** One-tap Tomorrow / Next week on inbox rows, both platforms, with undo.
- ~~**No undo after complete/dismiss.**~~ **(done 2026-07-03)** Undo toast on complete, item dismiss, and candidate dismiss, both platforms; `items.restore` + `ingestion.restoreCandidate` now exist as public mutations.
- **No swipe gestures on rows.** No `Swipeable` anywhere. Swipe-to-complete / swipe-to-snooze is instinctive iOS muscle memory; today everything is tap-into-detail or small tap targets. Still open — snooze/undo now give swipe actions something to trigger.
- ~~**No search.**~~ **(done 2026-07-03, items only)** Item-title search on inbox, both platforms, via the existing `search_title` index. Calendar and emails still have no search (emails need a new index — see §3).
- **No subtasks/checklists.** A trip item naturally decomposes into pay + form + pack list. Pairs with the capture-detail plan.
- **No priority/flag.** Minor for this domain (dates carry urgency) but worth a conscious decision.
- **No manual reordering** of undated tasks. Minor.
- **No item activity history in the UI.** The `itemEvents` audit table exists (assigned, dueDateChanged, sourceUpdated, …) but no screen renders it. In a shared household product, "who changed this / why did the time move" is more expected than in a solo todo app.
- **No attachments or links on items.** An item extracted from an email with a permission-slip PDF doesn't carry the PDF. Users expect to open the form from the item, not re-find the email.
- Tags / kid filtering — **(planned: kid tags)**. Note today's assignee filter is only Mine/Everyone, not per-member.

## 2. Calendar — vs Google/Apple Calendar

- **No external calendar sync** — **(planned: ICS feed)**. The #1 expectation gap here; until it ships the calendar is an island the second parent never looks at.
- **No per-event "Add to calendar" / .ics share.** Even before the feed ships, exporting one event to the system calendar via the share sheet is a cheap, heavily expected escape hatch.
- **No custom alerts on events** ("10 minutes before", "1 day before") — same gap as per-item reminders, but expected specifically wherever a thing looks like a calendar event.
- **No swipe navigation between months/weeks.** Prev/next buttons and a Today button exist; horizontal swipe is a gesture users try instinctively on any mobile calendar.
- **Location isn't actionable.** Items store `location` as a string; no "open in Maps" affordance. Tapping an address should launch Maps.
- **No week-start preference** (Sunday vs Monday). `dateFormatPreference` already establishes the settings pattern; week start is the sibling everyone expects, especially outside the US.
- **No recurring events** — same as recurrence above; "every Wednesday swimming" for a term cannot be represented today.
- No year view / continuously-scrolling agenda — genuinely optional at this stage.

## 3. Emails surface — vs a lightweight mail client

- **No search or filtering** of ingested emails (by sender, school, has-pending-candidates). Single paginated reverse-chron feed; hundreds of messages after a term. Note: unlike items, the `messages` table has **no search index**, so this is schema + query work, not just UI (correcting the original ranking's "index already exists" claim).
- **No archive/delete of individual emails.** The `archived` message status exists in the schema but no user-facing action sets it. People expect to clear clutter (duplicate forwards, junk).
- **No manual "re-run extraction" on a message.** Users can flag misses (good) but can't retry — e.g., after a better model ships. Expected once "found nothing / failed" states are visible.
- **Attachments aren't viewable.** Text is extracted from attachments, but there's no way to open/preview the actual PDF/image from the email detail. For school forms, viewing the original is core.

## 4. Sol / Ask — vs ChatGPT/Claude apps

- **Single conversation, ever.** The UI enforces exactly one thread; "clear" destroys history. Users expect multiple conversations with revisitable history ("what did Sol tell me about the trip last week?"). The backend (`assistantThreads`, `listThreads`) already supports multiple threads — this is purely a UI decision.
- **No voice input.** For this persona (parent, kitchen, holding a child) dictation arguably matters more than for a general chatbot.
- **No image input in chat.** "Snap the flyer" is **(planned: share-to-Solenne)**, but users will also try attaching a photo inside the Sol conversation, because every AI chat app allows it. Consider funneling both through the same extraction path.
- **No stop-generation, no retry/regenerate** on a failed or bad turn. A working row and failure notice exist, but not the tap-to-retry recovery affordance users expect.
- **No copy on messages.** Long-press to copy an answer (e.g., to paste into WhatsApp) is expected.

## 5. Mobile platform table stakes — vs any polished iOS app

- **No dark mode.** No `useColorScheme` anywhere; hard-coded light. System-dark users notice immediately and App Store reviews punish it. The `solenneColors` token system at least centralizes the work.
- **No home-screen widget.** Disproportionately valuable for the family-calendar category — a "today" widget is a daily-retention machine. Probably the highest-leverage platform gap.
- **No Siri / Shortcuts / App Intents.** Lower priority; also unlocks the Action Button.
- **No share extension** — **(planned: share-to-Solenne)**. Until then the app cannot receive anything from the OS share sheet, which users try unprompted.
- **No offline story.** Convex live queries mean a cold open with no signal shows spinners/blank states indefinitely. Users open this app at the school gate with one bar. Even a read-only cached snapshot of today+week would cover the critical moment. Explicitly test airplane-mode behavior.
- **No app-icon badge.** `getActionableBadgeCount` already exists server-side; surfacing it as the iOS badge (and clearing it) is cheap and expected for an inbox-shaped app.
- **Locale hardcoding.** Date formatting is pinned to `"en-US"` in several places despite the `dateFormatPreference` setting — UK users will see Jun 12 vs 12 Jun inconsistencies.

## 6. Household / collaboration — vs Cozi, FamilyWall

- **No per-member filter or member-colored views.** Mine/Everyone only. Cozi's signature feature is color-per-person; kid tags will cover kids but not the adults.
- **No item-level comments/notes between partners** ("I'll take this one, running late"). The assignment-alert push exists; the conversation around an item doesn't.
- Caregiver read-only sharing — **(planned: handoff link)**. That's the category's most-requested share shape.
- **No shared simple lists** (groceries/packing). Cozi-adjacent expectation; possibly deliberate scope-out, but "packing list for the trip" is inside the domain.
- **No data export.** Account deletion exists, but no "export my data" (CSV/ICS/JSON). Expected for trust; quasi-required posture for GDPR-adjacent markets.

## 7. Smaller polish gaps

- **No "duplicate item"** action (recreating similar events is common absent recurrence).
- **No per-item share** ("send this event to the other parent on WhatsApp" as text) — cheap and very on-persona.
- **Time-zone handling on items** is household-level only; fine for now, worth a note for travel edge cases.
- **No quiet hours for push.** Email timing is governed by `reminderHour`, but push notifications have no quiet-hours concept.

## Priority ranking

1. **Recurrence** — category-defining gap for school-year rhythms; blocks real data from being representable.
2. ~~**Search** (items + emails)~~ — **items done 2026-07-03**; emails still open and needs a new search index on `messages` (the "index already exists" claim only held for items).
3. ~~**Undo + snooze**~~ — **done 2026-07-03**; **swipe** remains open and is now cheap to add since it has actions to trigger (complete/snooze).
4. **Per-item/event reminders with lead time** — the daily-digest-only model breaks for timed events.
5. **Dark mode + widget + offline snapshot** as the platform-credibility package.
6. **Attachment viewing on email detail** — the trust loop breaks when the original form can't be seen.
