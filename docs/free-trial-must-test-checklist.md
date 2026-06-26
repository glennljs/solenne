# Free Trial — ABSOLUTELY Must-Test Checklist

> Distilled from `docs/free-trial-testing-plan.md` — the short list of things that
> genuinely gate launch. Grouped by *when* each one blocks you.
>
> **Mental model:** merging + deploying ≠ turning billing on. Prod ships with
> `ENFORCE_BILLING` off, behaving byte-identically to today. The top section makes the
> **deploy** safe; the middle section makes the **flip** safe — they're separate days.

---

## Before you merge + deploy (the dark-mode safety net)

The only items that block the merge itself. If dark mode is a true no-op, deploying is
safe and reversible.

- [ ] **All 5 test suites green** (Phase 1) — codegen, typecheck, convex, web, mobile.
      Non-negotiable gate; red = stop.
- [ ] **Dark mode is a no-op** (Phase 2) — with the flag off: a forwarded email still
      ingests + extracts, forwarding addresses still show, no cap shrinks, comp household
      still unlimited. This is the whole bet — prod sits in exactly this state.
- [ ] **Kill-switch works** — confirm `npx convex env remove ENFORCE_BILLING` instantly
      returns to dark. Your undo button; verify it *before* you need it.

## Before you flip enforcement ON (the money paths)

Nothing here blocks the deploy — only the eventual flip. Do them in dev/sandbox at your
own pace.

- [ ] **Gates block before spending money** (3.2.2) — an unentitled forwarded email must
      record a skip with **no body stored and no LLM call**. The one that costs real money
      if wrong.
- [ ] **Access truth table** (3.1) — the seven states resolve correctly. Two easy to get
      wrong: `in_grace` = read-only (existing reminders still fire, new ingestion stops);
      canceled-but-active-until-period-end stays open until the date passes.
- [ ] **Fail-open / fail-closed** (3.4) — if RevenueCat is unreachable, a recently-good
      household stays entitled within 72h, then flips closed after. Otherwise an RC outage
      locks out paying users.
- [ ] **One real sandbox purchase, end to end** (4.1–4.2) — test purchase → webhook fires
      → `billingWebhookEvents` row → mirror matches RC. Do this on **both** web and iOS
      (separate stores).
- [ ] **iOS restore + account switching** (6.5, 6.6) — reinstall restores without
      double-charge; signing in as a different user doesn't inherit the previous user's
      entitlement.

## Everything else (quality + economics, not safety)

Client UX copy (Phase 5), support drills (Phase 6), metrics/margin (Phase 7) matter, but
none can corrupt data or charge someone wrongly. Work through them after the deploy is
sitting safely in dark mode.
