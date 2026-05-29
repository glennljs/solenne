# Pricing Implementation Plan

Implementation contract for launching paid Solenne plans. Pricing strategy lives in
`docs/potential-monetisation.md`; this document consolidates the provider choice,
RevenueCat setup, Solenne billing model, rollout sequence, and operational checks.

## Decision

Use RevenueCat as the billing and entitlement system of record.

- Web purchases: RevenueCat Web Billing with Stripe connected as payment processor.
- iOS purchases: RevenueCat React Native SDK with Apple In-App Purchase.
- Subscription UI: RevenueCat Paywalls and Customer Center first; custom UI only when there is a clear product reason.
- Solenne backend: Convex mirrors RevenueCat status into household-scoped access records.
- App authorization: product code reads Solenne household billing state, not RevenueCat client state directly.

Do not build direct Stripe + Apple entitlement reconciliation for v1. The goal is to avoid custom lifecycle code for renewals, refunds, billing issues, grace periods, restores, product changes, and store-specific receipt handling.

## Pricing Setup

Paid access is household-scoped, not per-seat.

| | Free | Household | Family Plus | Concierge |
|---|---:|---:|---:|---:|
| Monthly | $0 | $9 | $15 | $29 |
| Annual | $0 | $79 | $129 | $249 |
| Emails / month | 25 | 250 | 750 | Unlimited |
| Image attachments / month | 10 | 75 | 250 | Unlimited |
| Household members | 2 | 5 | Unlimited | Unlimited |
| Forwarding addresses | 1 | 1 | Up to 3 | Unlimited |
| Calendar sync | No | Yes | Yes | Yes |
| Push / digest / reminders / assignment alerts | Email only | Yes | Yes | Yes |
| Reingestion controls | No | Yes | Yes | Yes |
| Custom household context | No | No | Yes | Yes + founder-tuned |
| Coparent / dual-home view | No | No | Yes | Yes |
| SMS reminders | No | No | Rate-limited | Higher cap |
| Support | Standard | Standard | Priority | Direct founder line |
| Onboarding | Self-serve | Self-serve | Self-serve | 30-min 1:1 |

Founders' deal:

- Founders' Household: $5/mo or $49/yr, locked for life.
- Cap to the first 200-500 households.
- Product behavior should match the Household tier unless a later decision says otherwise.

Launch note: the backend can model all tiers, but only sell tiers whose product promises are real. If Family Plus coparent/custom-context behavior is not built, sell Free + Household + Founders first and keep Plus/Concierge as pending pricing-page copy.

## RevenueCat Configuration

Create one RevenueCat project for Solenne production and use separate sandbox/test configuration before live launch.

Apps/providers:

- iOS app for Apple IAP.
- Web Billing config connected to Stripe.
- Android app later, when Android is in scope.

Entitlements:

- `household`
- `family_plus`
- `concierge`
- `founders_household`

Plan priority in Solenne:

`concierge > family_plus > founders_household > household > free`

Products:

| Canonical plan | Billing periods | RevenueCat entitlement |
|---|---|---|
| `household` | monthly, annual | `household` |
| `family_plus` | monthly, annual | `family_plus` |
| `concierge` | monthly, annual | `concierge` |
| `founders_household` | monthly, annual | `founders_household` |

Use consistent product-id conventions across stores, for example:

- `life.solenne.household.monthly`
- `life.solenne.household.annual`
- `life.solenne.family_plus.monthly`
- `life.solenne.family_plus.annual`
- `life.solenne.concierge.monthly`
- `life.solenne.concierge.annual`
- `life.solenne.founders_household.monthly`
- `life.solenne.founders_household.annual`

Offerings:

- `default`: currently sellable public plans.
- `founders`: founders' pricing products.
- `test`: sandbox-only offering for QA.

Customer identity:

- Use the Convex `users._id` as RevenueCat `appUserID`.
- Configure web and mobile RevenueCat SDKs with the same `appUserID`.
- Do not allow anonymous purchases in v1.
- Require sign-in before showing paid checkout/paywall.

Restore behavior:

- Decide and test in RevenueCat dashboard before launch.
- Default preference: authenticated-only purchases with conservative restore behavior.
- Sandbox-test same-device account switching, reinstall, restore, and web-purchased access on iOS before enabling production enforcement.

## Manual Setup Needed

These tasks require owner/admin access in external dashboards. Engineering can implement the Convex, web, and mobile integration before all setup is complete, but paid launch and production enforcement should wait until these are done.

Accounts and agreements:

- RevenueCat account with Solenne production and sandbox/test project access.
- Stripe account ready for live payments, including business details, tax details, bank account, and any required identity verification.
- Apple Developer Program and App Store Connect access with paid app agreements, tax, and banking completed for In-App Purchase.
- Dashboard access for whoever will debug launch issues: RevenueCat, Stripe, App Store Connect, Convex, and app store sandbox/test users.

RevenueCat dashboard setup:

- Create the Solenne RevenueCat project, iOS app, Web Billing config, entitlements, products, offerings, Paywall, and Customer Center.
- Connect Stripe as the Web Billing payment processor.
- Use the canonical entitlement and product IDs from this document unless the pricing source of truth changes.
- Configure the `default`, `founders`, and `test` offerings so only currently sellable plans are exposed.
- Configure authenticated customer identity only; do not enable anonymous-purchase flows for v1.
- Decide and document restore behavior in RevenueCat before production enforcement.

App Store Connect setup:

- Create the subscription group and Apple IAP products for every iOS product that will be sold at launch.
- Match product IDs, billing periods, prices, localizations, review metadata, and subscription terms to the RevenueCat configuration.
- Add sandbox testers for purchase, restore, cancellation, grace-period, account-switching, and TestFlight QA.
- Prepare App Review notes explaining that in-app purchases use Apple IAP and web-purchased access is restored through the signed-in Solenne account.

Stripe and web billing setup:

- Confirm the live Stripe account, supported payment methods, receipt/support information, and customer-portal behavior.
- Configure RevenueCat Web Billing with the Stripe connection and test checkout with identified Solenne users.
- Confirm web checkout does not create anonymous or unlinked paid access.

Secrets and environment variables:

- Provide RevenueCat public SDK keys for web and iOS, the RevenueCat server/API key, and the webhook Authorization secret.
- Add the billing webhook URL to RevenueCat after the Convex `httpAction` route exists.
- Set Convex environment variables separately for development, preview/staging if used, and production.
- Keep sandbox/test keys separate from production keys.

Product and support decisions:

- Confirm which tiers are actually sellable at launch: Free + Household + Founders by default unless Family Plus and Concierge promises are implemented.
- Confirm the Founders' Household cap and whether founders access is a public offering, invite-only offering, or manual grant.
- Decide how existing households are handled before enforcement: founders, legacy, or timed grace access.
- Prepare support responses for restore failures, duplicate accounts, refund requests, and "paid but capped" reports.

## Convex Billing Model

Convex owns Solenne access, not provider lifecycle computation.

Suggested tables:

```text
billingCustomers
  userId
  householdId
  revenueCatAppUserId
  environment
  createdAt
  updatedAt

householdBillingEntitlements
  householdId
  plan
  status
  activeEntitlementIds
  currentPeriodEndsAt
  managementUrl
  lastSyncedAt
  source
  createdAt
  updatedAt

billingWebhookEvents
  eventId
  appUserId
  eventType
  receivedAt
  processedAt
  status
```

Keep the schema optional/wide first, then backfill, then narrow only after production data is clean.

Plan state should be derived from RevenueCat CustomerInfo / REST customer state, not from webhook event type interpretation. Webhooks are invalidation signals.

## Purchase Flow

Before showing checkout/paywall:

1. User must be signed in.
2. User must have a current household.
3. User must be the household owner for paid-plan changes.
4. Client calls `billing.preparePurchase({ householdId })`.
5. Convex records `userId -> householdId -> revenueCatAppUserId`.
6. Client configures RevenueCat with the matching `appUserID`.
7. Client presents RevenueCat Paywall or Web Billing flow.

After purchase/restore:

1. Client asks RevenueCat for updated CustomerInfo.
2. Client calls `billing.syncCurrentUserBillingState`.
3. Convex fetches current RevenueCat state server-side.
4. Convex updates `householdBillingEntitlements`.
5. App refreshes from Convex billing query.

Do not grant server-side usage access only because the client says RevenueCat has an active entitlement. The client can optimistically update UI, but ingestion and other paid operations must check Convex.

## Webhook Flow

RevenueCat webhook handler:

1. Verify Authorization header.
2. Parse and validate event id, type, and `app_user_id`.
3. Deduplicate by event id.
4. Find the mapped Solenne billing customer.
5. Fetch current RevenueCat customer/subscriber state via server API.
6. Recompute Solenne household plan from active RevenueCat entitlements.
7. Update the household billing mirror.
8. Return quickly.

Do not implement business rules directly from event types such as `CANCELLATION`, `EXPIRATION`, `BILLING_ISSUE`, or `TRANSFER`. RevenueCat owns those lifecycle semantics.

## Feature Gating

Use a single backend helper for access:

```text
getHouseholdBillingAccess(ctx, householdId)
```

Return:

```text
plan
status
features
emailProcessingCap
imageProcessingCap
memberCap
forwardingAddressCap
canUseCalendarSync
canUsePushReminders
canUseReingestion
canUseCustomHouseholdContext
canUseCoparentView
canUseSmsReminders
```

Initial cap mapping:

| Plan | Email cap | Image cap |
|---|---:|---:|
| Free | 25 | 10 |
| Household | 250 | 75 |
| Founders' Household | 250 | 75 |
| Family Plus | 750 | 250 |
| Concierge | Unlimited | Unlimited |

The existing `households.emailProcessingCap` and `households.imageProcessingCap` fields can remain during migration, but the long-term source should be the billing-access helper so plan logic is centralized.

## Existing Users

Solenne is launched; paid enforcement must not regress existing households.

Before enforcement:

1. Backfill all existing active households into `legacy_founder` or a timed grace state.
2. Confirm every active household has a billing-access record.
3. Keep existing usage behavior unchanged until the mirror has been stable in production.

Recommended default:

- Existing beta/early households receive a founders' or legacy entitlement before caps are enforced.
- If product wants to move them to Free instead, do that as an explicit customer-communication decision, not an engineering default.

## Rollout

Phase 1: Provider setup

- Create RevenueCat project, iOS app, Web Billing config, products, entitlements, offerings, Paywall, and Customer Center.
- Connect Stripe to RevenueCat Web Billing.
- Configure App Store Connect IAP products.
- Verify sandbox purchases and web billing independently.

Phase 2: Backend mirror, no enforcement

- Add billing tables and backfill.
- Add prepare-purchase mapping.
- Add server-side RevenueCat sync.
- Add webhook ingestion.
- Add app-facing billing query.
- Add admin/debug sync for one user/household.

Phase 3: Client purchase surfaces

- Web Settings billing page.
- Mobile Settings billing page.
- Mobile RevenueCat Paywall.
- Mobile Customer Center / restore path.
- Web checkout/management path.

Phase 4: Soft launch

- Show current plan and usage.
- Show upgrade prompts when free households approach caps.
- Keep enforcement disabled.
- Alert on webhook failures, sync failures, and unmapped RevenueCat users.

Phase 5: Enforcement

- Enforce Free caps only after webhook/REST sync has behaved correctly in production.
- Fail open for known paid/legacy households during short RevenueCat outages.
- Fail closed only for households with no paid, founders, legacy, or grace state.

## Operational Checks

Before paid launch:

- Pull the largest active household's last-30-day email/image usage and estimate LLM cost.
- Confirm Household tier cost stays below the target margin.
- Confirm App Store products are approved or ready for review.
- Confirm RevenueCat sandbox and production configs are separated.
- Confirm web checkout uses identified customers, not anonymous redemption.
- Confirm iOS paywall includes clear subscription terms and restore/manage affordances.
- Confirm Apple review notes explain IAP and web-purchased access.
- Confirm no iOS in-app UI directs non-US users to web checkout.
- Confirm billing webhook secrets are set in Convex environment.
- Confirm existing households have legacy/founders/grace access.
- Confirm support runbook covers restore failures, duplicate accounts, refunds, and "paid but capped" reports.

## References

- RevenueCat Web Billing: https://www.revenuecat.com/docs/web/overview
- RevenueCat Web SDK: https://www.revenuecat.com/docs/web/web-billing/web-sdk
- RevenueCat Expo / React Native: https://www.revenuecat.com/docs/getting-started/installation/expo
- RevenueCat webhooks: https://www.revenuecat.com/docs/integrations/webhooks
- RevenueCat Customer Center: https://www.revenuecat.com/docs/tools/customer-center/customer-center-react-native
- RevenueCat REST API: https://www.revenuecat.com/docs/api-v2
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
