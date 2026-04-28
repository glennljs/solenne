# Marketing Source Instructions

## Purpose

`apps/marketing/src` contains the marketing app's source code: entrypoints, page composition, styles, and reusable UI for the public site.

## Layout Responsibilities

- `main.tsx`: app bootstrap and provider wiring.
- `App.tsx`: route-level composition for the marketing surface.
- `pages/`: route-level marketing pages that compose the public site.
- `components/`: reusable marketing UI sections and smaller view components.
- `content/`: shared public copy that is reused across rendered UI and SEO metadata or structured data.
- `seo.ts`: public route metadata, canonical URLs, pre-render route list, and JSON-LD helpers.
- `entry-server.tsx`: build-time server render entry used by `scripts/prerender.mjs`.
- `styles.css`: global styling for the marketing app.
- `assets/`: imported source assets used by the app bundle.

## Local Rules

- Keep page-level routing/composition in `App.tsx` or clearly page-oriented modules, not in leaf components.
- Keep reusable presentational sections in `components/`.
- Avoid importing product-app logic from sibling apps.
- Browser-only APIs must be guarded when code can run through the pre-render path. `entry-server.tsx` imports the app in Node during build.
- Search-facing content should render during pre-render. Avoid making important page copy depend on client-only state, effects, browser APIs, or post-hydration data.
- If UI copy also appears in structured data, keep the source text in `content/` and import it from both the component and `seo.ts`.

## When To Read

- Read this file before reorganizing `src/`, adding new source subdirectories, or changing bootstrap/provider behavior.
- Read this file before deciding whether code belongs in `App.tsx` versus `components/`.
- Read this file before adding route metadata, JSON-LD, or search-facing public copy.

## When To Update

- Update this file when the source layout changes.
- Update this file when entrypoint responsibilities move between files or subdirectories.
- Update this file when new local conventions are introduced for source organization.
- Update this file when SEO/pre-render source responsibilities move between files.
- Small implementation-only edits inside existing files do not require updating this file unless they change the source-layout guidance.
