# Docs Directory Instructions

## Purpose

`docs/` is the canonical home for active Solenne documentation. If a document is current and still guides product or implementation work, it belongs here.

## Active Docs And Responsibilities

- `old/`: archived planning docs kept for historical reference only.
- `wiki/`: comprehensive static HTML product and engineering reference for
  onboarding. Open `wiki/index.html` directly in a browser. The wiki records a
  dated repository snapshot and must distinguish implemented behavior,
  externally verified release state, active plans, and historical material.
- `free-trial-pricing-plan.html`: current product and technical implementation plan for a free-trial subscription launch, RevenueCat billing, Solenne household entitlement mirroring, rollout, and operational launch checks.
- `free-trial-implementation-plan.md`, `free-trial-testing-plan.md`, and
  `free-trial-must-test-checklist.md`: implementation status, acceptance
  sequence, launch gates, and rollback safety for the subscription rollout.
- `stripe-customer-portal-setup.md`: operator setup and verification for
  Stripe-hosted web subscription management.
- `capture-detail-product-plan.md`, `caregiver-handoff-link-product-plan.md`,
  `ics-calendar-feed-product-plan.md`, and `share-to-solenne-product-plan.md`:
  active future-feature plans; do not describe them as shipped without matching
  implementation evidence.
- `kid-tags-product-plan.md` and `home-screen-widget-product-plan.md`: product
  decisions for features that now have repository implementations; retain them
  for rationale while verifying release/platform status separately.
- `product-gap-audit-2026-07-02.md`: dated competitive/product gap snapshot. It
  is not a live feature-status source after its date.
- `crazy-ideas.md`: speculative product brainstorming, not an approved roadmap.

## Boundaries

- Keep active, current docs here.
- Move superseded or historical planning docs into `docs/old/`.
- Do not use `docs/old/` as the source of truth when a current doc exists in `docs/`.
- When code and a plan disagree about implemented status, document the conflict
  and verify the current code path; do not silently merge the two states.

## When To Read

- Read this file before adding, renaming, or archiving docs.
- Read this file before deciding whether a doc is active or archival.

## When To Update

- Update this file when a doc is added, removed, renamed, or reclassified between active and archived.
- Update this file when the responsibility of an active doc changes.
- Minor wording edits inside an existing doc do not require updating this file unless the doc's role changes.
