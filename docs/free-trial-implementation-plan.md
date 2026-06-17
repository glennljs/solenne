# Free Trial + Paid Household — Implementation Plan

> Engineering runbook for the decisions captured in `docs/free-trial-pricing-plan.html`.
> That doc is the *why*; this is the *how*, in build order, including the manual
> dashboard work that code depends on.
>
> **Locked decisions (do not re-litigate here):** fixed 14-day card-backed trial ·
> full Household caps during trial · `$9`/mo, `$79`/yr (annual hidden during trial) ·
> no founders SKU · the single existing household is comped manually (no migration) ·
> read-only grace on lapse · owner-leaves = take-over · caps derived from a versioned
> plan-config · RevenueCat is source of record, Convex mirrors · web + iOS built off one
> shared core with **decoupled release gates**.

Legend: **[MANUAL]** = you, in a provider dashboard (no code). **[CODE]** = in this repo.
**[OPS]** = config/secret/CLI. Each task lists the **file(s)** and an **acceptance bar**.

---

## 0. Current-state facts this plan builds on

- **Monorepo:** pnpm + turbo. Apps: `apps/web` (TanStack Router SPA), `apps/mobile`
  (Expo RN), `apps/marketing` (Vite site). Backend: `convex/`.
- **Caps already exist but are `"unlimited"`:** `households.emailProcessingCap`,
  `imageProcessingCap`, `aiUsageCap` (`convex/schema.ts:308-310`). New households are
  created unlimited (`convex/households.ts:64-66`). Caps are read via `getHouseholdCap`
  in `convex/email_usage.ts`, `convex/image_usage.ts`, `convex/ai_usage.ts`.
- **Inbound email pipeline:** `convex/resend_http.ts` (`resendInboundWebhook`, verified
  via HMAC + `env.RESEND_WEBHOOK_SECRET`) → `internal.resend_actions.processInboundEmailEvent`
  → message stored → `internal.ingestion_actions.processMessageExtraction` (the LLM call).
- **Forwarding activation:** `ensureForwardingSourceForHousehold` in `convex/forwarding.ts`
  generates/exposes the inbound address.
- **Webhook + env pattern to copy:** `convex/resend_http.ts` + `convex/http.ts` (router).
  `env` is imported from `./_generated/server`.
- **Auth/identity:** Convex Auth (`convex/auth.ts`, Apple + Google). `users._id` is the
  stable per-user key we will hand to RevenueCat.
- ~~**No billing/RevenueCat/Stripe code exists yet** — this is greenfield.~~ **Workstream A
  is now built** (`convex/billing.ts`, `lib/billing_plans.ts`, `revenuecat_http.ts`,
  `billing.vitest.ts` + edits) and shipped dark. See the STATUS box in §2.

These three call sites are the **enforcement gates**:
1. `ensureForwardingSourceForHousehold` (forwarding activation)
2. `resend_actions.processInboundEmailEvent` (inbound body storage / ingestion)
3. `ingestion_actions.processMessageExtraction` (LLM extraction)

---

## 1. Manual account & provider prerequisites (start these on day 1 — they have lead time)

These gate production but **not** development (use sandbox/test throughout). Kick off the
Apple paperwork immediately; it is the longest pole.

### 1.1 Apple **[MANUAL]**
- [ ] Apple Developer Program membership active (you have an app already, so likely done).
- [ ] App Store Connect → **Agreements, Tax, and Banking**: sign the **Paid Apps** agreement,
      complete tax forms and banking. *Subscriptions cannot go live until this is green.*
- [ ] Create an **Auto-Renewable Subscription Group** (e.g. `Household`).
- [ ] Create products: `life.solenne.household.monthly` ($9) and `life.solenne.household.annual` ($79).
- [ ] Add a **14-day free trial Introductory Offer** to the monthly product.
- [ ] Create an **In-App Purchase Key** (App Store Connect → Keys) for RevenueCat.
- [ ] Create **Sandbox testers** (Users and Access → Sandbox).

### 1.2 Stripe (web payments via RevenueCat's Stripe Billing + Managed Payments) **[MANUAL]**
- [ ] Stripe account: identity verification (**individual / sole proprietor is fine** — no company required), bank account, tax details.
- [ ] On **"Who should handle global sales?"** choose **"Let us handle it" (Managed Payments)** — Stripe becomes the **merchant of record** and collects **and remits** global sales tax / VAT / GST for ~+3.5%/txn. Decision rationale: app is globally available, so EU/UK VAT applies from the first non-US sale; MoR removes that compliance burden. *(We therefore do NOT run Stripe Tax ourselves.)*
- [ ] Statement descriptor: `SOLENNE.LIFE` (shortened prefix `SOLENNE` if prompted).
- [ ] Do **not** build a direct Stripe integration — RevenueCat's **Stripe Billing** integration owns the connection.

### 1.3 RevenueCat **[MANUAL]** (detail in §3 — depends on Apple/Stripe above)
- [ ] Create project. Add an **iOS app** (upload the App Store In-App Purchase Key) and a
      **Stripe Billing app with Managed Payments** (connect your Stripe account).
- [ ] Collect API keys (see §1.4).

### 1.4 Secrets / env vars **[OPS]**
Set Convex env in **dev**, **preview** (if used), and **prod** via `npx convex env set`:
- [ ] `REVENUECAT_SECRET_API_KEY` — server REST key, used by Convex to fetch authoritative
      customer state. **Server-side only; never ship to clients.**
- [ ] `REVENUECAT_WEBHOOK_SECRET` — the Authorization-header value you set on the RC webhook.

Client public SDK keys live in the app build configs, **not** Convex:
- [ ] `apps/web`: `VITE_REVENUECAT_WEB_BILLING_KEY` (RevenueCat Web SDK public key).
- [ ] `apps/mobile`: `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (RC iOS public SDK key).

**Acceptance:** `npx convex env list` shows the two server secrets in every environment;
no secret key is referenced from `apps/web` or `apps/mobile`.

---

## 2. Workstream A — Convex backend (the shared core; everything else depends on it)

Build order matters: schema → plan-config → access helper → comp grant → prepare/sync →
webhook → gates. The first release is **additive and enforcement-free** (gates ship dark).

> **STATUS — Workstream A is implemented and shipped dark (as of 2026-06-18).** All of
> A1–A10 are in the working tree in `convex/`; `pnpm exec convex codegen` and
> `tsc -p convex/tsconfig.json` are clean and `convex/billing.vitest.ts` has **16 passing
> tests**. `ENFORCE_BILLING` is unset (dark), so behavior is identical to pre-billing today.
> Per-task status and the deviations from the original spec are recorded inline below.
> **Outstanding before any enforcement flip:** (a) the legacy `*Cap="unlimited"` data
> migration (see A8 note); (b) comp the real **prod** household (A4 was run in **dev** only);
> (c) set `REVENUECAT_*` secrets + RC webhook config (§1.4/§3); (d) decide the comp-vs-numeric-
> override edge case (A4 note). Workstreams B–F not started.

### A1 — Schema **[CODE]** `convex/schema.ts`
Add (do not narrow any existing table):

- `billingCustomers` — `{ userId: Id<"users">, revenueCatAppUserId: string, createdAt, updatedAt }`.
  Indexes: `by_userId`, `by_revenueCatAppUserId`.
- `householdBillingAccess` (the mirror) —
  `{ householdId, plan: "household" | "comp" | "none", status: "trialing" | "active" | "in_grace" | "expired" | "canceled" | "none", source: "revenuecat" | "manual_comp", entitlementActive: boolean, ownerUserId?: Id<"users">, revenueCatAppUserId?: string, trialEndsAt?: number, currentPeriodEnd?: number, willRenew?: boolean, lastSyncedAt: number, lastKnownGoodActive: boolean, lastKnownGoodAt?: number }`.
  Index: `by_householdId`. (`lastKnownGood*` powers fail-open.)
- `billingWebhookEvents` — `{ eventId: string, type: string, receivedAt: number, processedAt?: number }`.
  Index: `by_eventId` (dedupe).
- `billingTrialClaims` — `{ householdId, ownerUserId, revenueCatAppUserId?, state: "reserved" | "started" | "converted" | "expired" | "canceled", reservedAt: number, expiresAt?: number }`.
  Indexes: `by_householdId`, `by_ownerUserId`, `by_revenueCatAppUserId`.
- `billingManualGrants` — `{ householdId, grantedByUserId, reason: string, createdAt: number }`.
  Index: `by_householdId`.

**Acceptance:** `pnpm exec convex codegen` clean; existing tables unchanged; new indexes
support lookup by household, owner user, RC app user id, and event id.

> **DONE** — all five tables added in `convex/schema.ts`. Extra fields beyond the spec:
> `householdBillingAccess` also has `managementUrl`, `lastProviderSyncFailedAt`,
> `lastProviderSyncError` and a second index `by_revenueCatAppUserId`; `billingWebhookEvents`
> has `appUserId` + index `by_appUserId`; `billingTrialClaims` has `updatedAt`. The claim
> `state` union is unchanged (no `abandoned` state — abandoned reservations are **deleted**,
> see A5). `households.*Cap` retained (not narrowed). New households created via
> `households.ts` no longer set the `"unlimited"` default.

### A2 — Versioned plan-config **[CODE]** `convex/lib/billing_plans.ts` (new)
Single source for caps + feature flags. Caps are **derived from this at read time**, never
stored per household.

```ts
export const BILLING_PLAN_VERSION = 1;
export const PLAN_CONFIG = {
  household: { emailCap: 250, imageCap: 75, aiCap: 250, partnerInvite: true },
  comp:      { emailCap: "unlimited", imageCap: "unlimited", aiCap: "unlimited", partnerInvite: true },
  none:      { emailCap: 0, imageCap: 0, aiCap: 0, partnerInvite: false },
} as const;
```
(Trial uses the `household` plan — full caps, per decision.)

**Acceptance:** changing a cap is a one-line edit here with no data migration.

> **DONE** — `convex/lib/billing_plans.ts` exactly as specified (`household` 250/75/250,
> `comp` unlimited, `none` 0). `BILLING_PLAN_VERSION = 1`.

### A3 — Access helper **[CODE]** `convex/billing.ts` (new) — the one read path
`getHouseholdBillingAccess(ctx, householdId)` returns:
`{ plan, status, entitlementActive, caps: {email,image,ai}, canActivateForwarding, canIngestEmail, canProcessLlm, trialEndsAt?, currentPeriodEnd? }`.

Logic:
1. If a `billingManualGrants` row exists → treat as `plan:"comp"`, all gates open. *(This is
   how the single existing household stays free forever.)*
2. Else read `householdBillingAccess`. Derive caps from `PLAN_CONFIG[plan]`.
3. `entitlementActive` true for `trialing`/`active`/`in_grace`. Gates open on active +
   comp. On `in_grace` (lapse) → **read-only grace**: keep existing reminders firing but
   `canIngestEmail`/`canProcessLlm` = false (only new ingestion stops).
4. **Fail-open:** if a provider fetch recently failed but `lastKnownGoodActive` is true and
   `lastKnownGoodAt` is within TTL (e.g. 72h), return entitled. Unknown/never-good → fail closed.

**Acceptance:** `email_usage`, `image_usage`, `ai_usage`, forwarding, and inbound handling
all read from this one helper; unit tests cover comp / trialing / active / in_grace /
expired / none / fail-open-within-TTL / fail-closed-unknown.

> **DONE** — `getHouseholdBillingAccess` in `convex/billing.ts`, with two deviations:
> 1. **Enforcement-aware caps.** Both the no-row and mirrored-row branches pass
>    `legacyUnmirrored: !isBillingEnforcementEnabled()`. So with the flag **off**, caps for
>    every household are `households.*Cap ?? "unlimited"` (byte-identical to pre-billing);
>    with the flag **on**, caps are `households.*Cap ?? PLAN_CONFIG[plan]`. This is what keeps
>    dark mode from zeroing caps for prepared/expired households.
> 2. **Member-readable read path.** The public `getAccess` query uses `requireHouseholdMember`
>    (not owner-only) so member clients can drive gating copy; `getAccessForHousehold` is the
>    internal variant. Purchase/sync/manage mutations stay owner-only.
>
> Gate booleans (`canActivateForwarding`/`canIngestEmail`/`canProcessLlm`) open only on `comp`
> or entitled `trialing`/`active`; `in_grace` returns them `false` (read-only grace) while
> `entitlementActive` stays `true`. Fail-open requires a recent provider failure **and**
> last-known-good within the 72h TTL.

### A4 — Comp the single existing household **[CODE/OPS]** `convex/billing.ts` + one-time run
Add `internalMutation grantComp({ householdId, reason })` inserting a `billingManualGrants`
row. Run it once for the current household id (via `convex/seed.ts` admin path or
`npx convex run`).

**Acceptance:** `getHouseholdBillingAccess` returns `plan:"comp"`, all gates open, for that
household — verified before any enforcement flips on.

> **PARTIAL** — `grantComp` implemented in `convex/billing.ts` (also upserts a `comp`
> `householdBillingAccess` row, and is idempotent on the grant). **Run in DEV only**, for
> the **"The Bennett Family"** household (`kd71q2h5…`); verified `plan:"comp" / active /
> entitlementActive:true`. Note: dev holds 6 test households, not the "single existing
> household" the spec assumed. **Prod comp is still pending** (decide which prod household,
> run at go-live). Edge case to decide: a numeric `households.*Cap` override still caps a
> comped household (the comp branch reads the override); if comp must always mean unlimited,
> make the manual-grant branch skip the override.

### A5 — Purchase prep **[CODE]** `convex/billing.ts`
`preparePurchase()` mutation: require signed-in **owner** of the **current** household
(reuse `requireHouseholdMember` + owner role check). Ensure a `billingCustomers` mapping
(`revenueCatAppUserId = users._id`). Reject if an unexpired conflicting trial claim exists
for this household / owner / app-user-id; otherwise create a short-lived `reserved`
`billingTrialClaims` row. Return `{ appUserId, offeringId }`.

**Acceptance:** non-owners and unauthenticated callers are rejected; a second household by
the same user cannot start a second trial; abandoned reservations expire.

> **DONE** — `preparePurchase` in `convex/billing.ts`. Reservation TTL = 30 min. Deviation:
> abandoned reservations are **deleted** on the next prepare (`expireStaleReservations`),
> not marked `expired`, so they never accumulate or permanently block re-trialing. (The
> consumption record that this deletion could lose is recovered in A6 — sync re-records it.)

### A6 — Sync from provider **[CODE]** `convex/billing.ts`
`syncCurrentUserBillingState()` action + internal `syncByAppUserId(appUserId)`: fetch
authoritative customer state from RevenueCat REST using `REVENUECAT_SECRET_API_KEY`,
recompute `householdBillingAccess` (set `lastKnownGoodActive`/`lastKnownGoodAt` on success),
and advance trial-claim state (`reserved`→`started`→`converted`/`expired`/`canceled`).
Call after purchase, restore, Customer Center return, and webhook invalidation.

**Acceptance:** access is recomputed from provider state, never from client claims; the
mirror matches the RC dashboard for a test customer across the lifecycle.

> **DONE** — `syncCurrentUserBillingState` (action) + `syncByAppUserId` (internal action) +
> `applyRevenueCatSync` (mutation) + `deriveProviderState` (RC REST parsing) in
> `convex/billing.ts`. On failure, `recordProviderSyncFailure` stamps
> `lastProviderSyncFailedAt` to drive fail-open. Deviation: when **no surviving trial claim**
> exists for the household and provider state is positive (`trialing`/`active`/`in_grace`),
> sync **inserts** a `started`/`converted` claim — this closes the abuse window opened by
> A5's reservation deletion (a trial that starts after its reservation was swept is still
> recorded and still blocks a second-household trial).

### A7 — Webhook **[CODE]** `convex/revenuecat_http.ts` (new) + register in `convex/http.ts`
Mirror the `resend_http.ts` pattern. `httpAction` at `/webhooks/revenuecat`:
1. Compare `Authorization` header to `env.REVENUECAT_WEBHOOK_SECRET` → 401 on mismatch.
2. Parse event; **dedupe** by `event.id` against `billingWebhookEvents` → 200 if seen.
3. Treat the event as an **invalidation signal only**: call `syncByAppUserId` to refetch
   authoritative state. Record `processedAt`.

Register alongside the existing Resend route in `convex/http.ts`.

**Acceptance:** replayed/duplicate events are no-ops; event types never directly mutate
business state; bad signature → 401.

> **DONE** — `convex/revenuecat_http.ts` registered at `/webhooks/revenuecat` in
> `convex/http.ts`. Two robustness deviations: (1) dedupe is **processed-aware** —
> `recordWebhookEventReceipt` returns `{duplicate, processed}` and the handler only short-
> circuits when `duplicate && processed`, so an event recorded-but-unprocessed (sync threw →
> 500) is retried by RevenueCat rather than silently acked; (2) events with no `app_user_id`
> ack `200` (nothing actionable) instead of `400`, avoiding RC retry loops. Auth is an exact
> `Authorization`-header match against `REVENUECAT_WEBHOOK_SECRET`.

### A8 — Wire caps to plan-config **[CODE]** `email_usage.ts`, `image_usage.ts`, `ai_usage.ts`
Replace the direct `household?.emailProcessingCap ?? DEFAULT` reads in each `getHouseholdCap`
with the cap from `getHouseholdBillingAccess`. Keep `households.*Cap` as an optional manual
override if present, else fall to plan-config. (Comp = unlimited, so the existing household
is unaffected.)

**Acceptance:** cap-derivation tests pass through the billing helper; existing unlimited
households see no behavior change.

> **DONE** — `getHouseholdCap` in `email_usage.ts`, `image_usage.ts`, `ai_usage.ts` now reads
> `getHouseholdBillingAccess(...).caps.*`; `households.*Cap` is honored as an override (see
> A3 enforcement-aware logic).
>
> **PENDING DATA MIGRATION (before enforcement):** the old `createHousehold` set
> `*Cap="unlimited"` on every existing household. Because the override **beats** plan-config,
> a legacy household that later subscribes would keep unlimited caps instead of 250/75/250 —
> a margin leak once `ENFORCE_BILLING` is on. A one-time `internalMutation` should null the
> auto-set `"unlimited"` overrides while preserving deliberate numeric overrides. Comp is now
> handled by `billingManualGrants`, so the cap fields should hold only intentional limits.

### A9 — Enforcement gates (ship **dark** first; flip later) **[CODE]**
- `convex/forwarding.ts` → in the mutation that calls `ensureForwardingSourceForHousehold`,
  bail unless `canActivateForwarding`. If a source row exists pre-billing, keep it inactive
  and have clients copy-disable the address.
- `convex/resend_actions.ts` `processInboundEmailEvent` → resolve household from the
  forwarding address, check `canIngestEmail` **before** fetching/storing the full body,
  normalized text/HTML, or attachments. If false, record only a minimal `billing_blocked`
  skip event; do **not** call the extraction pipeline.
- `convex/ingestion_actions.ts` `processMessageExtraction` → check `canProcessLlm` first.

Put all three behind a single `ENFORCE_BILLING` flag (Convex env or config constant) so the
mirror can bake in production with the flag off.

**Acceptance:** with the flag off, behavior is identical to today; with it on, an unpaid new
household cannot expose a forwarding address, store bodies, or trigger LLM cost; comp +
paid + trialing households are unaffected.

> **DONE** — all three gates plus a **fourth** on `attachment_actions.processMessageAttachments`
> (attachment LLM path), all behind `isBillingEnforcementEnabled()` (`env.ENFORCE_BILLING`,
> registered in `convex.config.ts`). Important deviation on the forwarding gate: instead of
> **throwing** (which blocked `households.createHousehold`, since it calls
> `ensureForwardingSourceForHousehold` inline), the helper now creates/keeps a **paused
> placeholder source with no `forwardingAddress`** when access is absent. So household
> creation always succeeds; the address simply isn't exposed until access exists. Inbound
> skip records a minimal `billing_blocked` event before any body fetch.

### A10 — Tests **[CODE]** `convex/billing.vitest.ts` (+ touch existing usage tests)
Owner-only prepare; webhook dedupe; provider-state recompute; comp grant; paid/trialing/
in_grace/expired/none access; fail-open within TTL vs fail-closed unknown; trial-claim
reservation expiry; duplicate-household trial denial; inbound skip-before-body-fetch;
forwarding-activation gating. Run `pnpm exec convex codegen` then `pnpm test:convex`.

> **DONE** — `convex/billing.vitest.ts`, **16 passing**. Covers: member-read vs owner-only
> prepare; comp gates; paid/in_grace/expired/canceled access; enforcement-aware caps (dark
> grandfather vs enforced plan-config); fail-open-within-TTL vs fail-closed; owner-only
> prepare + duplicate-household trial denial; abandoned-reservation deletion (no permanent
> block); sync recording consumption for a swept reservation; provider-state recompute;
> webhook idempotency (processed-aware); forwarding placeholder→active; inbound
> skip-before-body-fetch. `tsc -p convex/tsconfig.json` clean.

---

## 3. Workstream B — RevenueCat configuration **[MANUAL]** (parallel with §2; needed before §4/§5)

Do all of this in **sandbox/test** first; create live-priced products only after Phase-0
price/COGS signoff.

- [ ] **Entitlement:** `household` (the only entitlement). No founders entitlement.
- [ ] **Products:** import `life.solenne.household.monthly` / `.annual` from App Store
      Connect (iOS) and create the matching **Stripe Billing products via Managed Payments**.
      Attach the 14-day intro offer to monthly on both platforms.
- [ ] **Offering `default`:** packages = monthly (primary) + annual. Keep annual out of the
      trial-checkout path (client hides it while `trialing`).
- [ ] **Offering `test`:** for sandbox QA.
- [ ] **Customer Center:** enable hosted manage/cancel/restore.
- [ ] **Webhook:** point to `https://<your-convex-deployment>/webhooks/revenuecat`, set the
      Authorization header to `REVENUECAT_WEBHOOK_SECRET`.
- [ ] **Intro eligibility:** restrict to new customers / no prior subscription in project
      (Convex trial-claims enforce the household-level rule RC can't).
- [ ] **Keys:** copy server secret → `REVENUECAT_SECRET_API_KEY`; web public → web build;
      iOS public → mobile build.

**Acceptance:** a sandbox purchase on web and on iOS both grant the `household` entitlement;
the RC webhook reaches the Convex route and produces a `billingWebhookEvents` row.

---

## 4. Workstream C — Web client **[CODE]** `apps/web`

- [ ] Add the **RevenueCat Web SDK** (Stripe Billing + Managed Payments engine); init with
      `VITE_REVENUECAT_WEB_BILLING_KEY`, logging in with the Convex `users._id` as the app
      user id **after** auth.
- [ ] New `BillingSettingsSection.tsx` under `apps/web/src/components/routes/settings/`
      (sibling of `AccountSettingsSection.tsx`), linked from
      `apps/web/src/routes/_auth/_layout/settings.tsx`.
- [ ] Show: plan, trial status + trial-end date, renewal date, current usage, forwarding
      activation state, owner-only manage actions, support affordance.
- [ ] Start the **Stripe Checkout** flow (via RevenueCat) **only after** `billing.preparePurchase` succeeds.
- [ ] **Hide annual switching while status is `trialing`.** Offer annual only post-conversion
      with explicit pay-today-or-next-renewal copy.
- [ ] After checkout / Customer Center return, call `billing.syncCurrentUserBillingState`.

**Acceptance:** `pnpm --filter @solenne/web test` covers billing-tab states, owner vs
non-owner copy, checkout-after-prepare, and unpaid gating copy.

---

## 5. Workstream D — Mobile client **[CODE]** `apps/mobile` (no RevenueCat dep today)

- [ ] Add `react-native-purchases`; configure for iOS with `EXPO_PUBLIC_REVENUECAT_IOS_KEY`;
      `logIn(users._id)` after auth (an Expo dev/prod build is required — not Expo Go).
- [ ] iOS paywall entrypoint + restore-purchases + Customer Center/manage route, wired near
      `apps/mobile/src/screens/settings/` and `ConnectionsSettingsScreen.tsx`.
- [ ] Disable copy/share of the forwarding address until the backend reports active trial /
      paid / comp access (read the same access helper via a query).
- [ ] **iOS compliance:** no in-app steering to web checkout for digital access. A user who
      paid on web simply gets access via the Convex mirror on sign-in.

**Acceptance:** `pnpm --filter @solenne/mobile test` (`--watchman=false`) covers purchase-
state rendering and restore/manage routes; TestFlight sandbox purchase grants access.

---

## 6. Workstream E — Marketing copy **[CODE]** `apps/marketing`

Replace "free for early households" / "$0" / "no credit card" across the site (it's wider
than the pricing page — `Pricing.tsx`, `seo.ts`, `marketingFaqs.ts`, V2/Home heroes &
CTAs, and ad-campaign + SEO landing pages):
- [ ] Rewrite `/pricing` around "Start your 14-day free trial → then $9/month."
- [ ] Update SEO title/description, sitemap checks, FAQ.
- [ ] Add cancellation + renewal language before checkout ("No charge today. Then $9/month
      unless you cancel before renewal.").

**Acceptance:** a grep for the old free-beta phrases returns only archived `docs/old/`;
`pnpm --filter @solenne/marketing typecheck` clean.

---

## 7. Workstream F — Metrics **[CODE/OPS]**
Instrument before traffic: acquisition funnel, **activation (first useful processed email)**,
conversion/churn cohorts, unit-economics (provider USD cost + gross margin per trialing and
per paid household), support/trust signals. These are the launch gates in the HTML doc's
Success Metrics table. **Enforcement waits until worst-case trial utilization and paid
margin clear your approved threshold.**

---

## 8. Sequenced rollout (with decoupled web/iOS release gates)

| Phase | Gate to enter | Work | Exit criteria |
|---|---|---|---|
| **0 Decisions** | — | Confirm countries, tax, refund policy, gross-margin threshold (§1, §7) | Price/COGS signoff; Apple paperwork submitted |
| **1 Provider setup** | Phase 0 | §1 + §3 in **sandbox/test only** | Sandbox purchase grants `household`; webhook hits Convex |
| **2 Mirror (dark)** | Phase 1 | §2 A1–A10 with `ENFORCE_BILLING=off`; comp the existing household | Mirror matches RC for test customers in prod; comp verified — **code DONE dark + dev comp; pending: prod deploy/secrets, prod comp, legacy `*Cap` migration** |
| **3 Surfaces** | Phase 2 | §4 + §5 + §6 behind a launch flag / unreleased branch | Web & mobile billing UIs work against sandbox |
| **4 Soft launch** | Phase 3 | Route test users through real checkout; watch webhooks/syncs/metrics | Lifecycle + support drills pass; metrics dashboards live |
| **5a Enforce — web** | Phase 4 + margin gate | Flip `ENFORCE_BILLING` for web; publish marketing copy | New web households gated; comp household unaffected |
| **5b Enforce — iOS** | App Store approval | iOS build live; same flag already on | iOS purchase + restore verified in production |

**The decoupling:** 5a and 5b are independent. Web revenue starts the moment web is stable;
iOS flips live the instant its build clears App Store review. Apple's review cycle never
blocks web revenue.

---

## 9. Test & QA matrix

**Automated** (`pnpm test:convex`, `test:web`, `test:mobile`): see A10, §4, §5.
After Convex contract changes: `pnpm exec convex codegen` → `pnpm typecheck`.

**Manual provider QA (sandbox):**
- Web: trial start, cancel-before-renewal, failed payment at conversion, successful renewal,
  Customer Center, receipt email, refund after renewal; confirm annual hidden during trial.
- iOS (sandbox/TestFlight): purchase, restore, reinstall, account switching, cancellation,
  billing-retry/grace, duplicate-trial attempt, web-purchased access restored on sign-in.
- RC dashboard: customer state, entitlements, intro eligibility, webhook delivery + replay.

**Support drills:** duplicate account, paid-but-capped, canceled-but-active-until-period-end,
refund request, comped-household access, lapse → read-only grace (reminders still fire).

---

## 10. Go-live checklist (all must be true before `ENFORCE_BILLING=on`)
- [ ] Apple Paid Apps agreement + banking/tax green; live products created with versioned IDs.
- [ ] Stripe live (Managed Payments enabled, Stripe as MoR); RC **Stripe Billing** integration connected.
- [ ] `REVENUECAT_SECRET_API_KEY` + `REVENUECAT_WEBHOOK_SECRET` set in **prod**.
- [ ] Mirror has run in prod for a soak period; matches RC for real test customers.
- [ ] Single existing household comped and verified open.
- [ ] Fail-open TTL + last-known-good cache verified via a simulated provider outage.
- [ ] Unit-economics dashboard shows paid + worst-case-trial margin above threshold.
- [ ] Refund policy + support macros published.
- [ ] Marketing copy change staged behind the same flag.

---

### File-creation summary
**New — DONE:** `convex/lib/billing_plans.ts`, `convex/billing.ts`, `convex/billing.vitest.ts`,
`convex/revenuecat_http.ts`.
**New — pending (Workstreams C/D):** `apps/web/src/components/routes/settings/BillingSettingsSection.tsx`,
mobile paywall/restore screens under `apps/mobile/src/screens/settings/`.
**Edited — DONE:** `convex/schema.ts`, `convex/http.ts`, `convex/forwarding.ts`,
`convex/resend_actions.ts`, `convex/ingestion_actions.ts`, `convex/attachment_actions.ts`
(4th gate), `convex/email_usage.ts`, `convex/image_usage.ts`, `convex/ai_usage.ts`,
`convex/ingestion.ts` (`markMessageBillingBlocked`), `convex/households.ts` (drop `"unlimited"`
default), `convex/convex.config.ts` (`REVENUECAT_*` + `ENFORCE_BILLING` env).
**Edited — pending:** `apps/web/src/routes/_auth/_layout/settings.tsx`, `apps/mobile` package +
settings, `apps/marketing` pricing/SEO/FAQ/hero/ad surfaces.
</content>
</invoke>
