# Item Date Semantics

This document defines the canonical date semantics for Solenne items across backend queries and signed-in planning surfaces.

## Field Semantics

- `startAt`: when an item begins or happens. Use this for events, pickups, timed appointments, and any item whose most important planning question is when it starts.
- `dueAt`: when an item must be completed by. Use this for deadlines, forms, payments, and tasks where the key planning question is when it is due.
- `primaryDateAt`: derived planning-surface date used for ordering, range queries, and calendar placement. It is computed as `startAt ?? dueAt`.

## Usage Rules

- Calendar range queries and day grouping use `primaryDateAt`.
- Inbox and dashboard ordering use `primaryDateAt`, with undated items sorted last.
- UI date labels should show event-style timing when `startAt` exists, and due-style wording when only `dueAt` exists.
- When both `startAt` and `dueAt` exist, planning surfaces prefer `startAt` and keep `dueAt` as supporting detail.

## Migration Rule

- During the rollout, reads must tolerate older items where `primaryDateAt` has not been backfilled yet.
- New and updated items must write `primaryDateAt` immediately.
- After the backfill has completed, backend queries may rely solely on the `primaryDateAt` index.
