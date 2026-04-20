# Docs Directory Instructions

## Purpose

`docs/` is the canonical home for active Solenne documentation. If a document is current and still guides product or implementation work, it belongs here.

## Active Docs And Responsibilities

- `final-product-strategy.md`: canonical product strategy and positioning document.
- `item-date-semantics.md`: canonical contract for how `startAt`, `dueAt`, and `primaryDateAt` drive inbox and calendar behavior.
- `landing-page-design.md`: marketing-site design direction and landing-page guidance.
- `web-design-system.md`: canonical visual-system and component rules for the signed-in web migration.
- `webapp-maintainability-audit-2026-04-08.md`: read-only maintainability, security, and performance audit of the signed-in web app and its Convex-backed flows.
- `ui-migration/README.md`: canonical entrypoint for the iterative `apps/web` UI migration.
- `ui-migration/current-status.md`: live migration status snapshot.
- `ui-migration/iteration-log.md`: append-only migration work log.
- `ui-migration/parity-ledger.md`: current-vs-prototype parity tracking.
- `ui-migration/additions-ledger.md`: prototype-only additions and their shipping status.
- `ui-migration/deprecation-ledger.md`: deprecated frontend code removal tracker.
- `old/`: archived planning docs kept for historical reference only.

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
