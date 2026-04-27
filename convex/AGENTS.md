# Convex Backend Instructions

## Purpose

`convex/` owns the shared backend for marketing, web, and mobile. This directory contains the schema, Convex functions, auth wiring, and any backend-side domain logic that should remain the single source of truth.

## Mandatory Read First

- Always read `convex/_generated/ai/guidelines.md` before changing Convex code.
- Since convex is a document store with a flexible schema, any schema changes, especially new columns MUST ALWAYS be tied to a relevant backfill migration if necessary.

## What Belongs Here

- `schema.ts` and all data-model changes.
- Public and internal Convex functions.
- Convex auth and HTTP entrypoints when added.

## What Does Not Belong Here

- Generated files under `_generated/` should not be edited manually.
- Frontend-only state, UI logic, or documentation.

## Local Rules

- Treat `convex/schema.ts` as the backend schema source of truth.
- Keep public versus internal function boundaries explicit.
- Route outbound product email through the notification pipeline in `notifications.ts`.
  Direct `resend.sendEmail` calls should stay limited to auth, `email.ts` low-level
  helpers, and the notifications module.
- Do not add manual `AGENTS.md` files under `_generated/`.

## When To Read

- Read this file before editing schema, functions, auth config, or HTTP routes.
- Read this file before exposing a new backend surface to any client.

## When To Update

- Update this file when backend structure or conventions change.
- Update this file when major new backend entrypoints or subdirectories are introduced.
- Update this file when public/internal API expectations change.
- Small implementation-only function edits do not require updating this file unless they change directory-level guidance.
