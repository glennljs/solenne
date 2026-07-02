# Share to Solenne — Product Plan

## Summary

Let parents capture household admin that doesn't arrive by email: share a WhatsApp message or screenshot into Solenne from the OS share sheet, or snap a paper flyer with an in-app camera button. Shared content runs through extraction and lands as reviewable drafts — same trust loop as everything else in the product.

Email forwarding is Solenne's spine, but for the launch segment two intake channels rival it: the class WhatsApp group ("Don't forget wellies tomorrow!!") and the paper flyer in the book bag. Today both dead-end at "I'll remember" or a manual quick-create retype. This feature removes the biggest objection in onboarding conversations — "but half our school stuff comes through WhatsApp" — and it does so by plumbing the OS share sheet into pipelines that already exist: NL quick-create for text, the vision extraction stack for images.

## Goals

- Capture from WhatsApp/Messages/anywhere in ≤3 taps: share → Solenne → confirm drafts.
- Snap a paper flyer and get dated, typed drafts out of it.
- Reuse the existing extraction, review, and metering machinery — this is an intake feature, not a new pipeline.
- Every capture is reviewed before items are created (no silent item creation from noisy group-chat text).

## Non-Goals

- A WhatsApp bot, WhatsApp Business API integration, or any server-side chat ingestion.
- Auto-monitoring the camera roll or notifications.
- Multi-image capture in one share (v1: one image per capture).
- Web share-target (PWA) — v1 web gets clipboard paste only.
- Audio/voice capture.

## User Stories

- As a parent in the class WhatsApp group, I long-press the "wellies + £2 for the trip Friday" message, share to Solenne, and confirm two drafts: a bring item and a payment.
- As a parent holding a flyer, I tap the camera button in quick create, snap it, and get "Autumn Fair — Sat 18 Oct, 2pm" as an event draft with location.
- As a parent, I screenshot the nursery app's newsletter (which has no forwarding option), share it to Solenne, and the dates come out as drafts.
- As a reviewing parent, a blurry photo yields nothing useful — Solenne says so plainly and doesn't create junk.

## UX

### Entry points

1. **OS share sheet (mobile)** — Solenne appears as a share target for text and images.
   - Sharing opens the app directly into the **Capture Review** flow with the shared payload (see Architecture for the handoff mechanics).
   - Signed-out or no-household edge: land on sign-in, preserve the payload through auth, then continue to review.
2. **Snap a flyer (in-app camera)** — a camera icon in the existing quick-create composer (mobile). Opens camera or photo library, then the same Capture Review flow.
3. **Paste on web** — the web quick-create accepts pasted images (clipboard `paste` event) and long pasted text, routed through the same backend action. Cheap parity win.

### Capture Review (the one new screen)

Modeled on the existing quick-create draft confirmation, extended for captures:

- Header shows the capture source: the shared text (collapsed to ~4 lines, expandable) or the image thumbnail (tap to zoom — the parent must be able to check the flyer against the drafts).
- Draft cards beneath: type, title, date/time, location, kid tag (if kid tags shipped), amount and action link (if capture-detail shipped — screenshots of payment requests carry amounts too). Each card is editable inline and individually dismissible, matching quick-create's existing draft interaction.
- **Add all** / per-draft toggles → items created; confirmation toast deep-links to the inbox.
- Zero-extraction result: honest empty state ("Couldn't find anything actionable — you can add one manually"), with a one-tap fallback into manual create pre-filled with the shared text.
- Processing state: shared image extraction takes a few seconds; show the thumbnail immediately with a skeleton draft shimmer, never a blank spinner screen.

### Placement rationale

Capture Review is deliberately the *quick-create* trust model (user confirms drafts, items created directly, no `needsReview` flag) rather than the email model (candidates awaiting inbox review). The person sharing is standing right there with intent — making them approve twice (once at capture, again in the inbox) would kill the flow. This matches how `quickcreate.parse` already works: drafts are user-confirmed rather than review-flagged.

## Architecture

### Mobile share extension (the genuinely new part)

- Expo app → use `expo-share-intent` (config plugin; compatible with expo-router) to register share targets:
  - iOS: a native Share Extension target that **hands off to the host app** via deep link + app group storage, rather than doing any work in-process. iOS share extensions have tight memory limits (~120MB) and no access to our Convex session — handoff-to-app is both the simple and the reliable design.
  - Android: standard `SEND` intent filters (`text/plain`, `image/*`) routing into the same entry.
- Accepted payloads: plain text (length-capped at `MAX_EXTRACTION_INPUT_LENGTH`, truncate with notice), one image (jpeg/png/webp — the set `attachment_actions.ts` already supports; HEIC transcoded to JPEG client-side before upload).
- Build impact: adds a native target → new EAS build + App Store review pass. This is the schedule-driving line item; everything else is conventional app + Convex work.

### Backend flow

Text captures:

- Reuse the metered `quickcreate.parse` action path with a new **capture prompt mode**. The existing instruction prompt is tuned for terse first-person commands ("swim kit fri"); shared content is third-party prose — closer to email body text. Add a capture variant in `@solenne/email-extraction-core` (own version constant, same draft output shape) so eval tuning for one mode can't regress the other. Multi-message WhatsApp pastes (timestamps, sender names, emoji noise) are the canonical fixture.

Image captures (new action, `capture_actions.ts`):

1. Client uploads the image to Convex storage (standard upload URL flow).
2. Action reserves image capacity via the existing `image_usage.reserveImageProcessingCapacity` — same household cap as attachment images.
3. Vision extraction via the existing OpenRouter path (`google/gemini-2.5-flash-lite`, same model/plumbing as `attachment_actions.ts`), prompted directly for draft candidates (single hop: image → drafts; no intermediate OCR-text step to keep v1 latency and cost down).
4. Drafts returned to the client for Capture Review; confirmed drafts created through the existing item-creation path.

Audit: a `captureRuns` table mirroring `quickCreateRuns` (household, actor, requestId idempotency, provider/model/promptVersion, status, draftCount, plus `kind: "text" | "image"` and optional `imageStorageId`). Request-scoped idempotency prevents duplicate runs from share-sheet double-fires.

### Image retention

v1: the stored image exists for processing and debugging, then a cron (register in `convex/crons.ts`) deletes capture images after 7 days. Items created from a capture stand alone (with `evidenceText` from extraction); there is no persistent "source image" linkage in v1. Rationale: avoids a new evidence surface and keeps stored-photo privacy exposure short-lived. Revisit if users ask "where did this item come from?" for captures — the `captureRuns` row preserves the audit trail either way.

## Data Model (convex/schema.ts)

- New `captureRuns` table (above). No changes to `messages`/`sources` — captures are not messages and should not masquerade as them.
- `itemCreatedVia` union gains `v.literal("share")` (applied to both text and image captures; distinguishing them lives in `captureRuns.kind`). Additive union extension — existing docs unaffected, no backfill.
- `aiUsageKind`: capture text runs count as the existing `nlCreate`; image runs are metered by the existing `householdImageUsage` counters. New `billingCostFeature` literal `share_capture` so provider cost is attributable in `billingCostEvents`.

## Metering & Billing

- Reuses existing caps end-to-end: `aiUsageCap` units for text parses, `imageProcessingCap` for images — no new cap concepts, no pricing-page changes.
- Read-only households (billing enforced, no entitlement): capture entry points render disabled with the standard read-only messaging; the actions also enforce server-side, consistent with how quick-create is gated today.

## Backward Compatibility

- All schema changes are additive (new table, new union literals). Old app builds simply don't register the share target and never see the new screen.
- One deployment-order caveat: clients switching on `createdVia` must tolerate the unknown `"share"` value before any item with it exists — ship the tolerant client rendering (fall back to manual-style display) in a release **before** the backend starts writing it.
- `quickcreate.parse`'s existing public contract is untouched; the capture mode is a new argument defaulting to current behavior.

## Rollout Phases

1. **Phase 1 — snap a flyer + web paste**: in-app camera/library button, image capture pipeline, Capture Review screen, `captureRuns`, retention cron. No native share extension yet — this phase ships entirely within the normal build pipeline and proves the image-extraction quality.
2. **Phase 2 — share sheet**: `expo-share-intent` integration, iOS share extension handoff, Android intents, auth-preserving deep link, EAS/App Store pass. The WhatsApp use case unlocks here.
3. **Phase 3 — polish**: kid-tag and capture-detail fields on capture drafts (if those features have shipped), multi-image capture, share-target onboarding hint ("did you know you can share straight from WhatsApp?") after a user's third manual quick-create.

Phase order rationale: Phase 1 carries zero app-review risk and validates extraction quality on real flyers; the share extension (the risky, slow-to-iterate native piece) lands once the pipeline behind it is proven.

## Metrics

- Captures per WAU household, split text/image (adoption; watch whether WhatsApp-text or flyer-photo dominates — it decides Phase 3 priorities).
- Draft acceptance rate per capture kind (extraction quality; flyer photos will run lower than email — set expectations against evals, not against the email baseline).
- Zero-draft capture rate (frustration signal; pair with the manual-create fallback usage).
- % of capturing households still capturing in week 4 (habit formation — this feature only matters if it becomes reflexive).

## Risks & Open Questions

- **Flyer photo quality**: angled, shadowed, handwriting-annotated flyers will test the vision model. Phase 1's whole purpose is measuring this before the share extension amplifies volume. Build the eval fixture set from real flyer photos, not clean scans.
- **Share extension fragility**: `expo-share-intent` is a third-party config plugin touching native targets — pin the version, and budget an extra EAS iteration cycle. The handoff-to-app design minimizes what runs inside the extension, which is where the fragility lives.
- **Group-chat noise**: a shared WhatsApp thread may contain three actionable things and forty messages of chat. The capture prompt must be conservative (precision over recall) — a wrong draft costs review trust, a missed one costs nothing visible. Eval accordingly.
- **Privacy**: shared screenshots can contain unrelated personal content (chat history, other families' kids). Mitigations: 7-day image retention, images never leave the household scope, and privacy-policy coverage for photo capture. Do not add capture images to any support/debug tooling that outlives the retention window.
- **Auth-interrupted shares**: the payload must survive the sign-in round-trip (cold start from share → auth → review). If this proves flaky on iOS, an acceptable v1 fallback is requiring an existing session and showing "open Solenne and sign in first" — decide during Phase 2 implementation, not now.
