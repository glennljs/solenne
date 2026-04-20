# Web Design System

This document defines the approved visual and component rules for the `apps/web` migration.

## Typography

- Display: `Fraunces`
- Body and UI: `DM Sans`
- Mono: `IBM Plex Mono`

## Token Rules

- Shared tokens live in `@solenne/ui`
- Route code must not introduce one-off fonts, colors, radii, shadows, or motion values
- Dark-mode token slots may exist, but dark mode is not part of the migration scope

## Component Rules

- Primitives and recipes come from `@solenne/ui`
- New route-level primitives must not be created in `apps/web`
- Complex interactive surfaces should be wrapped in the shared package, not reimplemented per route

## Forbidden Patterns

- Recreating or importing from removed `apps/web/src/components/ui/*`
- Route-local duplicate button, badge, card, row, or chip components when a shared package version exists
- Hardcoded hex values or arbitrary type/radius/shadow values in route code
- Prototype-only UI that looks interactive but is not wired, flagged, or intentionally disabled
