# Stripe Customer Portal — no-login billing management

Web subscriptions run through **our own Stripe account** (`acct_1TjMhaGaitY0A4PC`,
sandbox `acct_1TlcaIGZnIDQcPhm`) behind RevenueCat (app type `stripe`, not RevenueCat
Web Billing). Stripe owns the customer, card, and invoices, so subscription management
lives in the **Stripe Customer Portal**.

RevenueCat's `management_url` for a Stripe subscriber is a portal *login link* (asks the
customer to re-authenticate by email). Instead, the app mints a no-login portal
**session** server-side in `convex/billing_portal.ts` (`createBillingPortalSession`) and
the web "Manage subscription" button opens that. Changes made in the portal flow back to
RevenueCat via Stripe webhooks → `/webhooks/revenuecat` → `applyRevenueCatSync`, so
nothing desyncs.

This doc is the dashboard/secret config that makes it work. **No further app code is
required** — the richer features below (plan switching, cancel, receipts, card updates)
are Stripe portal toggles.

## 1. Convex secret

Set `STRIPE_SECRET_KEY` on each deployment (a restricted key is fine — it needs
**Customers: read**, **Subscriptions: read**, **Billing Portal sessions: write**):

```sh
# production deployment (live key)
npx convex env set STRIPE_SECRET_KEY sk_live_...

# dev deployment (sandbox key, acct_1TlcaIGZnIDQcPhm)
npx convex env set STRIPE_SECRET_KEY sk_test_... --preview-name dev   # or via dashboard
```

Also confirm **`SITE_URL`** is set (the web app origin) — it's used as the portal
`return_url` (`${SITE_URL}/settings?tab=billing`). If `STRIPE_SECRET_KEY` is missing, or
no Stripe customer can be resolved (e.g. an App Store subscriber), the action returns
`null` and the app falls back to RevenueCat's `managementUrl` — i.e. today's behavior.

## 2. Activate the portal

Stripe Dashboard → **Settings → Billing → Customer portal**
(<https://dashboard.stripe.com/settings/billing/portal>). Do this in **both live and test
mode**.

- Activate the portal.
- Set business info (name, logo) + **privacy policy** and **terms** URLs (Stripe requires
  these to activate).
- Set a **default return URL** (belt-and-suspenders; the session also passes one).

## 3. Toggles to enable (this is the "full SaaS billing" part)

| Setting | Value | Why |
|---|---|---|
| **Customer information** | Allow updating email + billing address | Self-serve profile edits |
| **Payment methods** | Allow update | Fills the "update card" gap |
| **Invoice history** | Show | Powers the in-app "Billing history → View receipts" row |
| **Cancellations** | Allow cancel — *at end of billing period* | Self-serve cancel; optional retention/reason prompts |
| **Subscriptions → switch plans** | **ON** | The monthly ↔ annual switch, in-portal, with proration — no custom code |
| **Update quantity** | OFF | Household is single-seat |

For **switch plans**, add both prices as switchable products and set proration to
**"create prorations"**:

- **Live**: Household Monthly `prod_UirmAevjFMCNod`, Household Annual `prod_UirnbOsL9uiygB`
- **Sandbox**: Household Monthly `prod_Ul8t0OpGk0VfDW`, Household Annual `prod_Ul8tx7o9Ei0GJS`

## 4. How sync works (no extra wiring)

Portal action (cancel / switch / update card) → Stripe fires its webhooks → RevenueCat
ingests them → RevenueCat fires our webhook → `applyRevenueCatSync` updates
`householdBillingAccess`. The web client also re-syncs (`syncCurrentUserBillingState`)
when the user's tab regains focus after the portal.

## 5. iOS / App Store

App Store subscriptions are managed by Apple, not Stripe. For those subscribers
`createBillingPortalSession` returns `null` and the app opens RevenueCat's `managementUrl`
(Apple's subscription page). The Stripe portal is web-only — by store policy you cannot
manage an App Store subscription from a Stripe portal.

## Verify

1. Complete a **Stripe sandbox** web checkout for a test household.
2. Settings → Billing → **Manage subscription** → should drop straight into the portal
   with **no login**.
3. In the portal: switch monthly ↔ annual, then return to the app — the billing cycle row
   should update after sync. Cancel → status reflects `canceled` / `willRenew: false`.
