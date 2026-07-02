# Capture Detail — Action Links & Payment Amounts — Product Plan

## Summary

Increase the detail captured on every extracted item, in two ways:

1. **Action links ("Do it now")**: when the source email contains the link that completes the item — the signup form, the payment page, the booking system — extract it and surface a single prominent action button on the item.
2. **Payment amounts**: when a payment item states an amount ("£5 trip money," "$120 registration fee"), capture the amount and currency and display them on the item.

Both close the same gap: today an item tells you *that* something needs doing, but completing it means finding the original email, scrolling, and locating the link or amount again. The information is sitting in content we already process; we currently discard it.

This is a capture-fidelity feature, not a new surface — no new screens, no new nav. Every touched surface gets incrementally better.

## Goals

- One tap from item → the page where the action is completed.
- Payment items show what they cost without opening the source email.
- Zero hallucinated links or amounts — extracted only, verified server-side.

## Non-Goals

- Termly/monthly spend rollups or any spend-analytics view (explicitly deferred).
- Payment execution, payment tracking against bank data, or marking-paid automation.
- Link unfurling, previews, or in-app form filling.
- Multiple action links per item (v1 captures the single primary link).

## User Stories

- As a parent, I open "Sign permission slip" and tap **Open form** — I'm on the school's form in two seconds.
- As a parent reviewing candidates, I see the candidate already carries the correct signup link and a £12 amount, which tells me the extraction actually understood the email.
- As a parent reading the due-reminder email, I tap **Pay now** directly from the email without opening the app.

## UX

### Item detail (mobile `task.tsx`, web item panel)

- When `actionUrl` is present: a full-width primary button below the item summary.
  - Label derived from item type: `form` → "Open form", `payment` → "Pay now", `event`/`other` with a signup-ish link → "Open link". Keep the mapping in `packages/constants` so all surfaces agree.
  - The button shows the destination domain in small text beneath the label (e.g. "forms.school-gateway.com") — users should never tap a link blind.
  - Opens in the in-app browser on mobile (`expo-web-browser`), new tab on web.
- When `amountValue` is present on a payment: the amount renders in the item's meta row (e.g. "£5.00 · due Fri 10 Jul") and on the detail screen.

### Inbox rows and calendar agenda

- `InboxItemRow` / `AgendaRow`: payment items show the formatted amount inline in the existing meta text (`RowMeta`). No new row furniture.
- No action button on rows — the button lives on detail and in reminder emails only, to keep list density.

### Candidate review

- `CandidateRow` and the candidate detail view show the captured link domain and amount before approval. This is the trust checkpoint: the reviewer confirms detail correctness with the same tap that approves the item.

### Notification emails

- Due-reminder and weekly-digest templates (`convex/emails/`) render the action button for items that have one. This is the highest-leverage placement: the reminder email becomes directly actionable.

## Data Model (convex/schema.ts)

Additive optional fields on **both** `extractionCandidates` and `items` (candidate → item carry-through on promotion, same as existing fields):

```ts
// Action link
actionUrl: v.optional(v.string()),

// Payment amount — integer minor units to avoid float drift (500 = £5.00)
amountMinorUnits: v.optional(v.number()),
amountCurrency: v.optional(v.string()),   // ISO 4217, e.g. "GBP"
```

Notes:

- Minor units + currency, never floats or preformatted strings. Formatting is client-side via `Intl.NumberFormat` with the currency code.
- `amount*` fields are only ever set on `type: "payment"` candidates/items in v1 (enforced at write time, not in the validator, to keep the schema simple).
- No backfill migration required (optional fields; existing docs remain valid, per `convex/AGENTS.md`). Historical items simply lack the new detail.

## Extraction Pipeline Changes

In `@solenne/email-extraction-core` + call sites (`convex/ingestion_actions.ts`, `convex/quickcreate.ts`):

1. **Response schema** (`getExtractionResponseSchema()`): candidates gain optional `actionUrl`, `amountValue` (decimal as string, e.g. `"5.00"`), `amountCurrency`.
2. **Prompt rules**:
   - Return `actionUrl` only when a URL in the email is *the link a person would use to complete this item*. Newsletters full of links should yield nothing. One URL max, chosen for the specific candidate.
   - Return an amount only when the email states it explicitly for this item. Never compute, sum, or infer.
3. **Server-side URL verification (anti-hallucination)**: before persisting, verify the returned URL appears verbatim in the message's `normalizedText` or among hrefs in `normalizedHtml`. No match → drop the field. Only `http(s)` schemes accepted.
4. **Redirect-wrapper reality**: school platforms send tracking-wrapped links (Mailchimp, SafeLinks). Store the URL exactly as found — do not unwrap (wrapped links work; unwrapping risks breaking them). The domain shown in the UI is the wrapper domain; acceptable for v1, revisit if users report confusion.
5. **Amount validation**: parse the decimal string server-side into minor units; reject if not a valid positive decimal or currency not a known ISO code. `quickcreate` applies the same parsing so "£5 trip money fri" captures the amount too.
6. **Version bump**: `EXTRACTION_PROMPT_VERSION` increments.

Eval coverage (`evals/email`): emails with many links (must pick the right one or none), payment emails with multiple amounts (per-candidate association), amount-free payment mentions (must return nothing), currency symbol vs code parsing, wrapped-link fixtures.

## Backend Changes

- Candidate promotion (`inbox.ts`): carry the three new fields onto the created item.
- `items.ts`: accept the fields in manual create/edit paths (manual items can have links and amounts too); an "edit amount / edit link" affordance on item detail writes `itemEvents` (`edited`).
- Supersede/update flows (`changeState`): when a newer email updates an item, updated link/amount follow the existing field-update semantics.
- Email templates in `convex/emails/` gain the action button partial.

## Security & Trust

- Action links are user-forwarded content — same trust level as the email itself, but a one-tap button raises the stakes vs. a link buried in a source view. Mitigations:
  - Server-side verbatim-presence verification (the model cannot invent a URL).
  - Domain always displayed under the button.
  - `http(s)` only; no `javascript:`, `data:`, or app-scheme URLs.
- No outbound fetching of the URL by our backend (no SSRF surface, no link-checker).

## Backward Compatibility

- Optional fields only; old mobile builds ignore them and render items exactly as today.
- No function signature changes; promotion and create paths gain optional inputs.
- Email templates degrade gracefully: items without links render as they do now.

## Rollout Phases

1. **Phase 1 — schema + display**: fields on candidates/items, promotion carry-through, item detail button + amount display, manual edit affordances. (Manual items benefit immediately.)
2. **Phase 2 — extraction**: prompt/schema changes, URL verification, amount parsing, evals. Gate on eval precision before deploy.
3. **Phase 3 — email surfaces**: action buttons in due-reminder and digest templates.

## Metrics

- % of `form`/`payment` items carrying an `actionUrl` (capture coverage).
- Action-button tap-through rate from item detail and from reminder emails.
- % of payment items with an amount captured.
- URL verification drop rate (how often the model returns a link that fails verbatim verification — model-quality signal).

## Risks & Open Questions

- **Wrong link on the right item** (email contains both "pay for the trip" and "update your contact details" links): the eval suite must include these; if precision is poor, restrict v1 capture to `form` and `payment` types only, where link intent is least ambiguous.
- **Expiring links**: wrapped/tokenized links can die before the due date. Item detail keeps the existing "view source email" path as fallback; no additional handling in v1.
- **Multi-currency households**: stored per-item, formatted per-item — no aggregation in scope, so no conversion problem yet. The deferred spend view will need a policy.
