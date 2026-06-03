# Docs Directory Instructions

## Purpose

`docs/` is the canonical home for active Solenne documentation. If a document is current and still guides product or implementation work, it belongs here.

## Active Docs And Responsibilities

- `old/`: archived planning docs kept for historical reference only.
- `product-tour-flow.md`: current signed-in web product tour contract, including entry points, step order, required anchors, demo data behavior, analytics, and regression checks.
- `resilience-test-plan.md`: current cross-layer testing strategy and journey coverage matrix for Convex, shared packages, web, mobile, and Maestro smoke coverage.
- `potential-monetisation.md`: working pricing and tier plan (Free / Household / Family Plus / Concierge), founders' deal, and open decisions before paid launch.
- `pricing-implementation-plan.md`: current implementation contract for RevenueCat billing, Solenne household entitlement mirroring, rollout, and operational launch checks.
- `mobile-release.md`: mobile release process and checklist.
- `natural-language-prd.md`: backend PRD for natural-language usage — NL quick-create (parse-then-confirm), the in-app conversational assistant (Convex Agent component), and the unified idempotent AI usage meter. Split into three sequenced sub-PRDs (A: quick-create + meter infra, B: email-meter migration, C: assistant).

## Boundaries

- Keep active, current docs here.
- Move superseded or historical planning docs into `docs/old/`.
- Do not use `docs/old/` as the source of truth when a current doc exists in `docs/`.

## When To Read

- Read this file before adding, renaming, or archiving docs.
- Read this file before deciding whether a doc is active or archival.

## When To Update

- Update this file when a doc is added, removed, renamed, or reclassified between active and archived.
- Update this file when the responsibility of an active doc changes.
- Minor wording edits inside an existing doc do not require updating this file unless the doc's role changes.
