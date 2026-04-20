# Marketing Source Instructions

## Purpose

`apps/marketing/src` contains the marketing app's source code: entrypoints, page composition, styles, and reusable UI for the public site.

## Layout Responsibilities

- `main.tsx`: app bootstrap and provider wiring.
- `App.tsx`: route-level composition for the marketing surface.
- `pages/`: route-level marketing pages that compose the public site.
- `components/`: reusable marketing UI sections and smaller view components.
- `styles.css`: global styling for the marketing app.
- `assets/`: imported source assets used by the app bundle.

## Local Rules

- Keep page-level routing/composition in `App.tsx` or clearly page-oriented modules, not in leaf components.
- Keep reusable presentational sections in `components/`.
- Avoid importing product-app logic from sibling apps.

## When To Read

- Read this file before reorganizing `src/`, adding new source subdirectories, or changing bootstrap/provider behavior.
- Read this file before deciding whether code belongs in `App.tsx` versus `components/`.

## When To Update

- Update this file when the source layout changes.
- Update this file when entrypoint responsibilities move between files or subdirectories.
- Update this file when new local conventions are introduced for source organization.
- Small implementation-only edits inside existing files do not require updating this file unless they change the source-layout guidance.
