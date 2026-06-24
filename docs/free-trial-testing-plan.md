# Free Trial + Paid Household — Testing & Acceptance Plan

> Companion to `docs/free-trial-implementation-plan.md`. That doc is *what was built*;
> this is *how we prove it works*, in execution order: **automated regression → dev
> acceptance (dark) → dev acceptance (enforced) → provider/sandbox → client UX →
> lifecycle & support drills → metrics → prod acceptance / staged enforcement flip**.
>
> Each test lists **Setup → Action → Expected → Verify**. "Verify" names the exact
> Convex query/table, RC dashboard view, or UI surface that proves the result — so a
> pass/fail is observable, not a vibe.
>
> **Source-of-truth reminders the whole plan leans on:** RevenueCat is authoritative;
> Convex `householdBillingAccess` is a mirror recomputed by `syncByAppUserId`. The only
> behavioral switch is `ENFORCE_BILLING` (`env.ENFORCE_BILLING === "true"`,
> `isBillingEnforcementEnabled()`). With it **off** every household behaves byte-identically
> to pre-billing. Access is read in exactly one place: `getHouseholdBillingAccess`
> (public `billing.getAccess`).

---

## 0. Test environment matrix & global preconditions

| Lever | Dev | Prod |
|---|---|---|
| Convex deployment | `coordinated-vulture-325` (dev) | prod (`api.solenne.life`) — not yet deployed |
| `ENFORCE_BILLING` | toggle freely for acceptance | **off until staged flip** (§7) |
| RevenueCat app | Test Store `appa1f73f31e7` (sandbox QA) + iOS/Stripe sandbox | iOS `app55996f7963` + Stripe `appf6e36d44b9` live |
| RC webhook target | `coordinated-vulture-325.convex.site/webhooks/revenuecat` (live) | `api.solenne.life/webhooks/revenuecat` (down until custom domain mapped) |
| Comp household | "The Bennett Family" `kd71q2h5…` (done) | TBD prod household (pending) |

**Before any phase:**
- `npx convex env list` (target deployment) shows `REVENUECAT_SECRET_API_KEY` and
  `REVENUECAT_WEBHOOK_SECRET`. Confirm no public SDK key is referenced from Convex.
- Know how to flip the flag per env: `npx convex env set ENFORCE_BILLING true` /
  `npx convex env remove ENFORCE_BILLING`. **Treat the flag as the master kill-switch.**
- Have a way to read tables: `npx convex run` for internal queries, or the Convex dashboard
  data browser for `householdBillingAccess`, `billingTrialClaims`, `billingWebhookEvents`,
  `billingManualGrants`, `billingCustomers`, `billingCostEvents`, `billingMetricsSnapshots`.

---

## Phase 1 — Automated regression baseline *(gate to everything; run on every change)*

This is the cheapest, highest-leverage gate. Nothing below proceeds on a red suite.

| ID | Command | Expected |
|---|---|---|
| 1.1 | `pnpm exec convex codegen` | clean, no diff surprises |
| 1.2 | `pnpm typecheck` (root) incl. `tsc -p convex/tsconfig.json` | clean |
| 1.3 | `pnpm test:convex` | full suite green (baseline ~287; **billing.vitest 19**, plus `billing_metrics.vitest`, `ingestion.vitest`, `account_deletion.vitest`) |
| 1.4 | `pnpm test:web` | green (baseline ~118; incl. `settingsRoute`, `InboxCapNotice`) |
| 1.5 | `pnpm test:mobile` | green (baseline ~44; incl. `BillingSettingsScreen`, `RevenueCatBridge`, `ConnectionsSettingsScreen`) |

**Coverage already asserted by 1.3–1.5 (do not re-test manually unless a gap is found):**
owner-only prepare; duplicate-household trial denial; abandoned-reservation deletion + re-trial;
sync recording consumption for a swept reservation; restore-without-prepare (incl. no-active-purchase
no-link regression); webhook idempotency (processed-aware); provider-state recompute;
enforcement-aware caps (dark grandfather vs enforced plan-config); `clearLegacyUnlimitedCaps`
keeps numeric / drops auto-unlimited; fail-open-within-TTL vs fail-closed; forwarding
placeholder→active; inbound skip-before-body-fetch; mobile sign-in/out identity handoff;
enforcement-aware forwarding gate.

**Acceptance bar:** all five green. If you touched a Convex contract, 1.1→1.2 must precede 1.3.

---

## Phase 2 — Dev acceptance, **dark mode** (`ENFORCE_BILLING` unset)

**Goal: prove the mirror can bake in prod with zero behavior change.** This is the state
prod will sit in during the soak, so it must be boring.

| ID | Setup | Action | Expected | Verify |
|---|---|---|---|---|
| 2.1 Dark = no-op | flag unset; pick an unmirrored, uncomped dev household | forward a real email through the full pipeline | email ingests, extracts, suggestions appear exactly as pre-billing | item/suggestion created; no `billing_blocked` skip event |
| 2.2 Caps grandfathered | same household, no `householdBillingAccess` row | call `billing.getAccess` | `caps` = `households.*Cap ?? "unlimited"`; `enforced:false`; all gate booleans open | `getAccess` payload (`enforced` flag present) |
| 2.3 Forwarding still works | unmirrored household | open Connections settings (web + mobile) | forwarding address shown/copyable (mobile locks only when `enforced && !canActivateForwarding`) | address visible; copy action enabled |
| 2.4 Numeric override honored | the dev household with deliberate `emailCap:100` | read access | caps reflect `100`, not plan-config and not unlimited | `getAccess.caps.email === 100` |
| 2.5 Comp household | Bennett `kd71q2h5…` | read access | `plan:"comp"`, `status:"active"`, `entitlementActive:true`, caps unlimited, all gates open | `getHouseholdBillingAccess` |

**Acceptance bar:** with the flag off, **every** household — mirrored, comped, or neither —
behaves like today. No forwarding address is hidden, no email is skipped, no cap shrinks.

---

## Phase 3 — Dev acceptance, **enforcement ON** (`npx convex env set ENFORCE_BILLING true` in **dev only**)

**Goal: prove each gate, each access state, and the cap math do the right thing when armed.**
Run this in dev with synthetic households so you can construct each state directly (insert
`householdBillingAccess` rows / grant comp / null caps) without waiting on a real RC lifecycle.

### 3.1 Access-state truth table (the core of correctness)

For each state, construct the mirror row, then read `billing.getAccess` and attempt the gated
operations. Expected gate booleans:

| `status` (mirror) | `entitlementActive` | `canActivateForwarding` | `canIngestEmail` | `canProcessLlm` | Notes |
|---|---|---|---|---|---|
| `comp` (manual grant) | true | ✅ | ✅ | ✅ | caps unlimited |
| `trialing` (entitled) | true | ✅ | ✅ | ✅ | caps = household 250/75/250 |
| `active` | true | ✅ | ✅ | ✅ | caps = household 250/75/250 |
| `in_grace` | **true** | ❌ | ❌ | ❌ | **read-only grace** — existing reminders still fire; only *new* ingestion stops |
| `expired` | false | ❌ | ❌ | ❌ | |
| `canceled` | false | ❌ | ❌ | ❌ | distinct from "active until period end" — see 3.1a |
| `none` | false | ❌ | ❌ | ❌ | brand-new unmirrored household under enforcement |

- **3.1a Canceled-but-active-until-period-end:** mirror with `willRenew:false` but
  `currentPeriodEnd` in the future and `status:"active"` → gates stay **open** until period end.
  Verify access flips closed only after `currentPeriodEnd` passes (drive via a re-sync).
- **3.1 Verify for in_grace specifically:** confirm an already-scheduled reminder still
  delivers, but a newly forwarded email records a skip and never reaches the LLM.

### 3.2 The four enforcement gates (each must block *before* spending money)

| ID | Gate / file | Action under enforcement, no access | Expected | Verify |
|---|---|---|---|---|
| 3.2.1 | Forwarding activation (`forwarding.ts`) | create a new household; inspect forwarding source | household creation **succeeds**; source is a **paused placeholder with no `forwardingAddress`** (does not throw) | source row exists, `forwardingAddress` empty; client copy-disabled |
| 3.2.2 | Inbound ingestion (`resend_actions.processInboundEmailEvent`) | forward an email to an unentitled household's address | **no body/HTML/attachment fetched or stored**; only a minimal `billing_blocked` skip recorded; extraction pipeline never called | skip event present; no message body; no LLM cost event |
| 3.2.3 | LLM extraction (`ingestion_actions.processMessageExtraction`) | force a message into extraction for unentitled household | bails on `!canProcessLlm` before the model call | no extraction output; no provider cost |
| 3.2.4 | Attachment extraction (`attachment_actions.processMessageAttachments`) | message with attachment, unentitled | attachment LLM path bails | no attachment extraction; no cost |

**Critical ordering assertion (3.2.2):** the `canIngestEmail` check must happen *before* any
body fetch. Verify by confirming the skipped message has **no stored body** — that's the whole
point (don't pay storage/egress for email you won't process).

### 3.3 Cap exhaustion (numeric caps on household plan: email 250 / image 75 / ai 250)

| ID | Setup | Action | Expected | Verify |
|---|---|---|---|---|
| 3.3.1 Email cap hit | entitled household, set `emailCap` low (e.g. 2) | forward emails past the cap | over-cap message is **capped, not entitlement-blocked**: `usagePeriod` stamped (distinct from the unset/entitlement-block path) | message row has `usagePeriod`; `email_usage.getHouseholdCappedEmailNotice` returns a count |
| 3.3.2 Web cap notice | after 3.3.1 | open operational inbox (web) | `InboxCapNotice` banner: "reached this month's email limit — N forwarded emails weren't processed… manage your plan" | banner renders with correct N |
| 3.3.3 Notice clears | new usage period | re-read | notice gone | `getHouseholdCappedEmailNotice` empty |
| 3.3.4 Mobile gap | mobile inbox after 3.3.1 | open mobile inbox | **known gap:** no cap notice on mobile yet (follow-up to port `getHouseholdCappedEmailNotice`) | document as known limitation, not a blocker |
| 3.3.5 Comp ignores caps | comp household, even with a numeric override present | forward many | **edge to decide (A4 note):** a numeric `*Cap` override still caps a comped household today. Confirm desired behavior before prod comp; if comp must mean unlimited, the manual-grant branch must skip the override | observe whether override caps comp; record decision |

### 3.4 Fail-open / fail-closed (resilience when RevenueCat is unreachable)

| ID | Setup | Action | Expected | Verify |
|---|---|---|---|---|
| 3.4.1 Fail-open within TTL | mirror with `lastKnownGoodActive:true`, `lastKnownGoodAt` < 72h ago; simulate provider fetch failure (`lastProviderSyncFailedAt` recent) | read access | returns **entitled** (gates open) | `getAccess` open despite stale provider |
| 3.4.2 Fail-closed past TTL | same but `lastKnownGoodAt` > 72h ago | read access | returns **not entitled** | gates closed |
| 3.4.3 Fail-closed unknown | never-good household + provider failure | read access | not entitled | gates closed |

### 3.5 Trial-claim lifecycle (abuse prevention)

| ID | Setup | Action | Expected | Verify |
|---|---|---|---|---|
| 3.5.1 Owner-only prepare | non-owner / unauthenticated | `billing.preparePurchase` | rejected | error; no claim row |
| 3.5.2 Reservation | owner, clean state | `preparePurchase` | `reserved` claim (TTL 30 min); returns `{appUserId, offeringId}` | `billingTrialClaims` row `reserved` |
| 3.5.3 Duplicate-household denial | same user already has a started/converted trial on household A | prepare on household B | rejected (one trial per owner/household/app-user) | no second claim |
| 3.5.4 Abandoned reservation | leave a `reserved` claim past 30 min | next `preparePurchase` | stale reservation **deleted** (not marked expired); user can re-trial | old row gone; new `reserved` created |
| 3.5.5 Sweep recovery | reservation swept (3.5.4) but trial actually started at RC | run `syncByAppUserId` | sync **inserts** a `started`/`converted` claim → still blocks a second-household trial | claim re-recorded; 3.5.3 still holds |

**Acceptance bar for Phase 3:** the truth table, all four gates, cap path, fail-open TTL, and
trial-claim rules all behave as above. **Then flip the dev flag back off** (`npx convex env
remove ENFORCE_BILLING`) to return dev to dark for client work — unless client UX testing needs
it on.

---

## Phase 4 — Provider integration (sandbox / Test Store)

**Goal: prove RevenueCat ↔ Convex mirror is faithful across a real lifecycle, before any UI
trust.** Mirror must equal the RC dashboard at every step.

### 4.1 Webhook plumbing
| ID | Action | Expected | Verify |
|---|---|---|---|
| 4.1.1 Auth | POST to `/webhooks/revenuecat` with wrong `Authorization` | **401** | response |
| 4.1.2 Dashboard test event | RC dashboard → "Send test event" to the **dev** webhook | 2xx; a `billingWebhookEvents` row; triggers `syncByAppUserId` | row present with `processedAt` |
| 4.1.3 Dedup (processed) | replay the same `event.id` after it processed | **200 no-op**, business state unchanged | single row; no double mutation |
| 4.1.4 Retry-on-failure | event recorded but sync threw (recorded-but-unprocessed) | RC retries (not silently acked) | handler returns non-2xx until processed |
| 4.1.5 No app_user_id | event lacking `app_user_id` | **200** (nothing actionable), no retry loop | acked, no state change |

### 4.2 Mirror fidelity across the lifecycle (Test Store / sandbox customer)
Walk one sandbox customer through each transition and after each, compare
`householdBillingAccess` to the RC customer view:

`preparePurchase` → **purchase (trial)** → `trialing` → **convert** → `active` →
**payment fail** → `in_grace` → **recover** → `active` → **cancel** → active-until-period-end →
`expired`; plus **restore** and **refund-after-renewal**.

| ID | Transition | Expected mirror | Verify |
|---|---|---|---|
| 4.2.1 | trial start | `status:trialing`, `trialEndsAt` set, `entitlementActive:true`, `lastKnownGoodActive:true` | mirror == RC entitlement |
| 4.2.2 | conversion | `status:active`, `currentPeriodEnd` set, claim `converted` | mirror == RC |
| 4.2.3 | payment fail | `status:in_grace`, `entitlementActive:true` | mirror == RC grace |
| 4.2.4 | recovery | back to `active` | mirror == RC |
| 4.2.5 | cancel | `willRenew:false`, active until `currentPeriodEnd`, then `expired`/`canceled` | mirror tracks period end |
| 4.2.6 | restore | sync **without** prepare creates/links mapping, no new trial reserved | `billingCustomers` mapping; no spurious claim |
| 4.2.7 | refund after renewal | refund webhook recorded; access recomputed | mirror reflects revocation; metric recorded |

**Never trust client claims:** confirm at one step that access is recomputed from RC REST, not
from anything the client passed.

### 4.3 Intro-offer / eligibility (open items from §3 of impl plan — verify, don't assume)
| ID | Check | Expected |
|---|---|---|
| 4.3.1 | 14-day intro offer exists on monthly **both** App Store and Stripe | trial actually grants `trialing`, not immediate `active` |
| 4.3.2 | Intro eligibility restricted to new customers at RC | RC-level reuse blocked; Convex trial-claims enforce the household rule RC can't |
| 4.3.3 | Customer Center enabled (manage/cancel/restore) | hosted management URL resolves |

**Acceptance bar:** sandbox purchase on web **and** iOS both grant the `household` entitlement;
webhook produces a `billingWebhookEvents` row; mirror matches RC at every lifecycle step.

---

## Phase 5 — Client UX acceptance (web + mobile)

**Goal: every billing-relevant state renders correct copy and the right actions, owner vs
non-owner.** Drive against sandbox. Automated coverage exists (settingsRoute / BillingSettingsScreen);
this is the manual confirmation of look + flow.

### 5.1 Web (`apps/web` BillingSettingsSection) — preconditions: `VITE_REVENUECAT_WEB_BILLING_KEY` set in the build
| ID | State | Expected UI |
|---|---|---|
| 5.1.1 | `none`, owner | "Start 14-day free trial" CTA; checkout only after `preparePurchase` succeeds |
| 5.1.2 | `none`, non-owner | read-only copy, no checkout CTA |
| 5.1.3 | `trialing` | trial status + trial-end date; renewal date; **annual switch hidden** |
| 5.1.4 | `active` | renewal date; annual offered with explicit pay-today-or-next-renewal copy |
| 5.1.5 | `expired`/`canceled` | routes to **Restore/Manage**, not a "Start trial" CTA that prepare would reject (P2 fix) |
| 5.1.6 | usage/forwarding | shows current usage + forwarding activation state |
| 5.1.7 | checkout flow | `preparePurchase` → RC purchase UI → on return `syncCurrentUserBillingState` |
| 5.1.8 | Customer Center return | resync fires via focus listener + fallback timer registered **before** `window.open` (works without window handle) |
| 5.1.9 | cap exhaustion | `InboxCapNotice` banner on operational inbox (links to manage plan) |

### 5.2 Mobile (`apps/mobile` BillingSettingsScreen) — needs an **EAS dev/prod build** (not Expo Go) + `EXPO_PUBLIC_REVENUECAT_IOS_KEY`
| ID | State / flow | Expected |
|---|---|---|
| 5.2.1 | keyless / Expo Go / Android build | SDK no-ops; purchase/restore hidden; **no steering to web checkout** (iOS compliance); UI read-only |
| 5.2.2 | start trial | `preparePurchase` → native purchase → `syncCurrentUserBillingState` |
| 5.2.3 | restore | `syncCurrentUserRestoredBillingState` (creates mapping, no trial reserved) |
| 5.2.4 | manage | opens RC `managementUrl` in `expo-web-browser` → re-sync on return |
| 5.2.5 | identity handoff | sign out → `logOut`; sign in as a different user → `logIn(users._id)`; SDK never stays identified as the previous user |
| 5.2.6 | web-purchased access | user who paid on web signs into iOS → access via Convex mirror, no in-app purchase needed |
| 5.2.7 | forwarding gate | Connections screen locks copy **only** when `enforced && !canActivateForwarding`; dark mode keeps copy enabled |

**Acceptance bar:** state matrix renders correctly on both platforms; owner/non-owner copy
differs; checkout never starts before `preparePurchase`; every return path resyncs.

---

## Phase 6 — Lifecycle & support drills (end-to-end, sandbox)

Scripted runs that mimic real support tickets — the §9 drills, made concrete.

| ID | Drill | Steps | Expected |
|---|---|---|---|
| 6.1 | Web: cancel before renewal | start trial → cancel during trial | no charge; access ends at trial end; `expired` |
| 6.2 | Web: failed payment at conversion | trial → force card decline at convert | enters `in_grace`/dunning per RC; read-only grace; recovers on fix |
| 6.3 | Web: successful renewal | active across a renewal boundary | stays `active`; `currentPeriodEnd` advances; no surprise re-grant |
| 6.4 | Web: receipt email | complete checkout | receipt delivered (Stripe MoR) |
| 6.5 | iOS: reinstall + restore | purchase → delete app → reinstall → restore | access restored, no double charge, no new trial |
| 6.6 | iOS: account switching | user A purchased → sign out → sign in user B | B does **not** inherit A's entitlement |
| 6.7 | iOS: billing-retry/grace | sandbox renewal failure | grace reflected in CustomerInfo → mirror `in_grace` |
| 6.8 | iOS: duplicate-trial attempt | user with prior trial tries again on a second household | denied (Convex trial-claims) |
| 6.9 | Support: paid-but-capped | paid household hits email cap | banner shows; reminders/other features unaffected |
| 6.10 | Support: comped-household | comp household | unlimited, all gates open, no billing UI pressure |
| 6.11 | Support: lapse → read-only grace | move to `in_grace` | **existing reminders still fire**; new ingestion stops |
| 6.12 | Owner leaves household | owner with active sub leaves | take-over semantics: household access continues per design (verify the new-owner path) |

**Acceptance bar:** every drill ends in the documented state with no double-charge, no
silent data loss, and grace preserving existing reminders.

---

## Phase 7 — Metrics & unit-economics verification (launch gate per §7)

| ID | Check | Expected | Verify |
|---|---|---|---|
| 7.1 | Funnel events | checkout opened/completed/canceled/failed, restore started/completed/failed, manage opened, support clicked all emit from web + iOS | `packages/analytics` events in PostHog |
| 7.2 | Activation milestones | first forwarding activation, first email received, first useful processed email (`candidateCount>0`), first suggestion accepted, unpaid inbound skip — idempotent per household | `convex/billing_metrics` rows stable on repeat |
| 7.3 | Lifecycle metrics | checkout prepared, trial started/converted, recovered, lapsed, canceled, sync failed, refund — **observation-only, never mutate entitlement** | metric rows; entitlement unchanged |
| 7.4 | Unit economics | `billingCostEvents` capture provider USD for email/attachment/quick-create; `billingMetricsSnapshots` aggregate usage + cost + est. revenue + gross margin per household/period | snapshot row math sane |
| 7.5 | Privacy/cleanup | metrics included in household deletion cleanup | `account_deletion` removes metric rows |
| 7.6 | OPS dashboards | PostHog/RC dashboard views built; owner alerting for restore/surprise-renewal/support spikes; **owner-approved gross-margin threshold recorded** | dashboards live; threshold documented |

**Acceptance bar:** `billingMetricsSnapshots` is the source of truth for the margin gate, and
**worst-case trial utilization + paid margin clear the approved threshold** — this is a hard
gate on enforcement.

---

## Phase 8 — Prod acceptance & staged enforcement flip

Mirrors the §8 rollout. Prod stays **dark** until the soak and gates pass.

### 8.1 Prod readiness (all true before flipping anything)
- [ ] Apple Paid Apps agreement + banking/tax green; live products with versioned IDs.
- [ ] Stripe live (user's own Stripe acct as MoR + Stripe Tax); RC Stripe app connected.
- [ ] `REVENUECAT_SECRET_API_KEY` + `REVENUECAT_WEBHOOK_SECRET` set in **prod** (`npx convex env list`).
- [ ] Prod deployed + `api.solenne.life` mapped as a Convex HTTP-actions custom domain;
      RC "Send test event" to `api.solenne.life/webhooks/revenuecat` returns 2xx and triggers `syncByAppUserId`.
- [ ] Marketing copy change staged behind the same flag; legacy-copy grep clean.
- [ ] Refund policy + support macros published.

### 8.2 Prod one-time data runs (run in order, dry-run first)
| ID | Command | Expected |
|---|---|---|
| 8.2.1 Migration dry-run | `npx convex run billing:clearLegacyUnlimitedCaps '{"dryRun":true}'` (prod) | eyeball `{scanned, cleared}`; deliberate numeric overrides survive |
| 8.2.2 Migration apply | `npx convex run billing:clearLegacyUnlimitedCaps '{}'` (prod) | auto-set `"unlimited"` overrides nulled; numeric kept |
| 8.2.3 Comp prod household | decide the comp-vs-override edge (3.3.5) **first**, then `npx convex run billing:grantComp '{"householdId":"<PROD_ID>","reason":"…"}'` | `getHouseholdBillingAccess` → `plan:"comp"`, gates open |

### 8.3 Prod dark soak (flag off)
- [ ] Mirror runs in prod for a soak period; matches RC for real test customers (re-run Phase 4.2 fidelity against prod).
- [ ] **Fail-open verified via a simulated provider outage** (Phase 3.4 against prod): last-known-good cache + 72h TTL behave.
- [ ] Re-confirm Phase 2 (dark = no-op) holds in prod: no production household loses forwarding, ingestion, or caps.

### 8.4 Staged flip (decoupled — web and iOS are independent)
| ID | Gate | Action | Exit criteria |
|---|---|---|---|
| 8.4.1 **5a Enforce web** | 8.1–8.3 pass + **margin gate (Phase 7) clears** | `npx convex env set ENFORCE_BILLING true` (prod) + publish marketing copy | new web households gated; **comp household unaffected** (re-verify Bennett-equivalent prod comp); existing paid/trialing unaffected |
| 8.4.2 **5b Enforce iOS** | App Store approval of the iOS build | iOS build live (flag already on) | iOS purchase + restore verified in production; web-purchased access restored on iOS sign-in |

**Post-flip smoke (prod, immediately after 8.4.1):**
- A brand-new household cannot expose a forwarding address, store bodies, or trigger LLM cost.
- The comp household and an existing paid/trialing household are completely unaffected.
- Webhooks still deliver; mirror still matches RC; metrics still flow.

---

## 9. Rollback / kill-switch

`ENFORCE_BILLING` is the single revert. If anything in §8.4 misbehaves:
`npx convex env remove ENFORCE_BILLING` → instant return to dark (behavior identical to
pre-billing) with **no data migration and no client redeploy**. The mirror, webhooks, and
metrics keep running while dark, so you can diagnose without losing state. The legacy-cap
migration (8.2) is not auto-reversible — that's why it's dry-run-first and runs *before* the
flip, not as part of it.

---

## 10. Sign-off matrix

| Phase | Owner | Gate to next | Status |
|---|---|---|---|
| 1 Automated baseline | dev | all 5 suites green | ☐ |
| 2 Dev dark | dev | dark = byte-identical no-op | ☐ |
| 3 Dev enforced | dev | truth table + 4 gates + caps + fail-open + claims | ☐ |
| 4 Provider sandbox | dev | webhook + mirror fidelity + intro-offer verified | ☐ |
| 5 Client UX | dev | web + mobile state matrix | ☐ |
| 6 Lifecycle/support drills | dev | all drills land in documented state | ☐ |
| 7 Metrics/economics | ops | margin gate clears threshold | ☐ |
| 8.1–8.3 Prod readiness + soak | ops | checklist + soak + fail-open sim | ☐ |
| 8.4.1 Enforce web | ops | post-flip smoke clean | ☐ |
| 8.4.2 Enforce iOS | ops | App Store live + prod purchase/restore | ☐ |

**Known limitations to track (not launch blockers, but log them):** (a) no mobile inbox cap
notice yet (3.3.4); (b) comp-vs-numeric-override edge undecided (3.3.5 / 8.2.3); (c) assistant
chat has token telemetry but no provider USD cost in snapshots.
