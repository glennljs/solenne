# Kid Tags — Product Plan

## Summary

Let households register their kids once, then have Solenne automatically tag every extracted item with the kid it's about. Kid tags become a first-class visual layer across the product: color-coded calendar dots, filterable views, and chips on inbox rows and item detail.

The extractor almost always has the kid's name available ("Maya's class trip," "Year 3 swimming — Oliver's group"). Today that signal is thrown away and parents mentally re-derive it on every row. For the launch segment (households with kids 5–12, frequently more than one), "which kid is this for?" is the first question asked of every item.

## Goals

- Zero-effort tagging: parents add kid names once; the AI does the rest.
- Make multi-kid calendars legible at a glance (color per kid).
- Enable per-kid filtering on calendar and inbox.
- Lay the data foundation for the caregiver handoff link (per-kid day sheets) and future per-kid digests.

## Non-Goals

- Kid accounts, kid logins, or kid-facing surfaces of any kind.
- Tagging adults/members (items already have `ownerUserId` for responsibility; kid tags answer "about whom," not "owned by whom").
- Multi-kid tagging in v1 (one kid per item; see Open Questions).
- Backfilling historical items (optional later phase).

## User Stories

- As a parent of two kids, I open the calendar and instantly see which dots are Maya's and which are Oliver's.
- As the reviewing parent, I approve a candidate that's already tagged with the right kid and never have to type the name.
- As a parent, I tap Maya's chip and see only her upcoming week.
- As a parent whose school email says "your child" with no name, I tag the item myself in one tap.

## UX

### Setup (Settings → Household)

- New "Kids" section under the existing household settings screen (`apps/mobile/app/settings/household.tsx` and the web equivalent).
- Add kid: name (required), color (picked automatically from a fixed palette, adjustable), optional nicknames/aliases (e.g. "Ollie" for "Oliver") used for matching.
- Kids can be archived, never hard-deleted, so historical items keep resolving.
- Onboarding: add an optional "Who are your kids?" step after household creation. Skippable; the feature is entirely additive.

### Candidate review (Inbox)

- `CandidateRow` shows a small colored kid chip when the extractor tagged a kid.
- Chip is tappable pre-approval to change/remove the kid (opens the same picker as item detail). Correcting before approval is the main trust-building loop.
- Untagged candidates show nothing (no empty-state chip noise).

### Items and calendar

- Item detail (mobile `task.tsx`, web item panel): kid picker row, always editable. Edits write an `itemEvents` entry (`edited`).
- Calendar (`MonthCell`, `AgendaRow`, `WeekAgenda`, `DayAgenda`): event dots and agenda rows tinted with the kid's color; `CalendarLegend` gains kid entries.
- Filter: a horizontal chip row (All / per-kid) above the calendar and inbox lists. Client-side filtering in v1 — household item volumes are small.
- Single-kid households: tagging still happens (it feeds the handoff link and future features) but chips are de-emphasized on rows since they carry no disambiguation value; the calendar skips per-kid coloring.

### Ask + Quick Create

- Quick create ("swim kit for Maya fri") should resolve kid names the same way extraction does.
- The assistant's `createItems`/`updateItem` proposal payloads gain an optional kid reference; proposal cards render the chip.

## Data Model (convex/schema.ts)

New table:

```ts
kids: defineTable({
  householdId: v.id("households"),
  name: v.string(),
  aliases: v.optional(v.array(v.string())),
  color: v.string(),            // token from a fixed palette, e.g. "coral"
  archivedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
}).index("by_householdId", ["householdId"]),
```

Additive optional fields (no backfill required; existing docs remain schema-valid, matching the `actionability` rollout pattern):

- `items.kidId: v.optional(v.id("kids"))`
- `extractionCandidates.kidId: v.optional(v.id("kids"))`

Indexes: none needed for v1 (client-side filtering). If server-side per-kid queries are needed later, add `items.by_householdId_and_kidId`.

Migration note (per `convex/AGENTS.md`): new columns are optional with no backfill migration required. An optional later migration could name-match historical items, but this is explicitly out of scope for launch.

## Extraction Pipeline Changes

All in `@solenne/email-extraction-core` plus the call sites in `convex/ingestion_actions.ts` and `convex/quickcreate.ts`.

1. **Prompt input**: extraction calls receive the household's active kid names + aliases (small list, cheap tokens). New placeholder in the prompt template alongside the existing household context.
2. **Response schema** (`getExtractionResponseSchema()`): each candidate gains optional `kidName: string | null`. Instruct the model to return a name **only** when it appears (or an alias appears) in the email content — never inferred.
3. **Server-side resolution**: the Convex side resolves `kidName` → `kidId` by case-insensitive exact match against names and aliases. No match → drop the tag silently. The model never sees or emits IDs.
4. **Version bump**: `EXTRACTION_PROMPT_VERSION` increments; `messageExtractionRuns.promptVersion` already records this.
5. **Guardrail**: if the household has zero kids configured, the kid section is omitted from the prompt entirely — zero behavior change for existing households until they opt in.

Eval coverage: add cases to `evals/email` — multi-kid households, alias matching, "your child" (must not guess), sibling names in one email (tag per candidate, not per email).

## Backend Functions

- `kids.ts`: `list`, `create`, `rename`, `setAliases`, `setColor`, `archive`, `unarchive` — all household-member gated, following `household_members.ts` authorization patterns.
- `items.ts`: `setKid(itemId, kidId | null)` mutation + accept `kidId` in create paths; emit `itemEvents` on change.
- Candidate promotion (`inbox.ts`): carry `kidId` from candidate to item on approve.
- Validation everywhere: `kidId` must belong to the item's household.

## Backward Compatibility

- All schema changes are optional fields or new tables — old app versions ignore them completely.
- Existing households see no change until they add a kid (extraction prompt unchanged when the kid list is empty).
- No change to any existing public function signature; only additive optional args.

## Rollout Phases

1. **Phase 1 — foundation**: `kids` table, CRUD, settings UI, manual kid picker on items, chips + calendar colors. Ships value on its own (manual tagging).
2. **Phase 2 — auto-tagging**: extraction + quick-create prompt changes, candidate chip with pre-approval correction, evals.
3. **Phase 3 — assistant**: proposal payloads carry kid refs; Ask can answer "what does Maya have this week?" via a kid filter on its item-query tools.

## Metrics

- % of active households with ≥1 kid configured (adoption).
- % of extraction candidates auto-tagged in multi-kid households (coverage).
- Tag correction rate at review time (precision proxy — the number to watch; target <10%).
- Calendar filter usage per WAU.

## Risks & Open Questions

- **Wrong-kid tags** are worse than no tag. Mitigation: exact/alias match only, "only if named in the email" prompt rule, easy pre-approval correction, and the correction-rate metric gating Phase 2 rollout.
- **Multi-kid items** ("both kids' sports day"): v1 tags nothing or one kid. If evals show this is common, consider `kidIds: v.array(...)` before Phase 2 rather than migrating later. Decision needed before Phase 2 schema freeze.
- **Privacy**: kid names go to the LLM provider along with email content that already contains them — no new data category, but note it in the privacy policy's model-data section.
- **Palette collisions**: fixed palette of ~8 distinguishable colors; households with more kids than colors recycle with initials in the dot.
