# Marketing Components Instructions

## Purpose

`apps/marketing/src/components` contains reusable UI pieces for the public marketing site.

## What Belongs Here

- Reusable landing-page sections such as hero, FAQ, CTA, footer, and waitlist components.
- Small supporting UI pieces used by those sections.
- `marketing/`: public landing-page sections and visuals.
- `shared/`: shared marketing layout primitives like the logo and page chrome.

## What Does Not Belong Here

- App bootstrap logic.
- Cross-app shared component libraries.
- Signed-in product components that belong in `apps/web` or `apps/mobile`.

## Local Rules

- Prefer components that are composable and clearly scoped to the marketing site.
- Keep side effects and provider wiring outside this directory unless a component explicitly owns a public interaction like waitlist submission.
- If a component becomes page-specific and is no longer reusable, move that responsibility back up to the page composition layer.
- For SEO-sensitive sections, render important copy into the initial HTML. Do not hide essential search-facing text behind React state that only mounts after a click.
- FAQ sections must use crawlable semantic markup such as `<details>` and `<summary>`, with answers present in the built HTML.
- If component copy is reused for JSON-LD or metadata, keep the copy in `../content/` rather than duplicating it inside the component.

## When To Read

- Read this file before adding a new component subtree or moving view logic into or out of `components/`.
- Read this file before changing FAQ, hero, pricing, feature, or other search-facing landing-page sections.

## When To Update

- Update this file when component responsibilities shift.
- Update this file when new subdirectories or component conventions are added.
- Update this file when the boundary between reusable components and page composition changes.
- Update this file when component-level SEO or crawlability conventions change.
- Small implementation-only edits to existing components do not require updating this file unless they change directory-level guidance.
