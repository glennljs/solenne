# Web App Instructions

## Purpose

`apps/web` is the signed-in Solenne web application.

## Current Status

Bootstrapped with Vite + React 19 + TanStack Router v1 + Convex Auth + PostHog.

## Boundaries

- Public landing and unauthenticated acquisition flows stay in `apps/marketing`.
- Shared backend logic stays in `convex/`.
- Product docs stay in `docs/`.

---

## Frontend Code Guidelines

All agents writing frontend code in this app must follow these principles:

### 1. SLAP (Single Level of Abstraction)
Each component's JSX should read like a table of contents. No deeply nested `<div>` trees inline. Extract semantic sub-components so the parent reads clearly (e.g. `<StatsBar />`, `<FilterChips />`, `<CardGrid />`), not `<div className="..."><div className="...">`.

### 2. Reusable components
Extract when a pattern appears **twice** or when it makes a component easier to read (SLAP). Don't abstract prematurely for a single use.

### 3. Design config in variables
Colors, spacing tokens, and brand values live in `styles.css` `@theme` or `src/lib/constants.ts`. No scattered hardcoded values across components.

### 4. No magic numbers in Tailwind
Use Tailwind's scale (`gap-3`, `p-4`, `rounded-xl`), not arbitrary values (`gap-[13px]`, `m-[10px]`). Exception: truly one-off values that don't fit the scale (e.g. a specific sidebar width).

### 5. Colocate types
Define component prop types in the same file. Only extract to a shared location for types used across multiple files (e.g. `Item`, `Member`).

### 6. Composition over props sprawl
If a component exceeds 5–6 props, use children/slots or break into smaller pieces rather than adding more props.

### 7. Consistent naming
PascalCase components, filename matches export. `ActionCard.tsx` exports `ActionCard`. No `index.tsx` barrel files (they make search/navigation harder). Route files are the only exception (`__root.tsx`, `_auth/dashboard.tsx`, etc.).

### 8. Named arrow function exports
Always use `export const Component = () => {}`. No `function` declarations, no `export default`. The only exception to this is route files, which should use function so we can follow Tanstack router best practice of having the route configuration above the root component for the route.

### 9. Single commponent files
Every component should live with it's own file and should only be colocated with types etc. and not other components.

### 10. Shared UI System
Do not add shadcn components or recreate `apps/web/src/components/ui`.
Use the shared branded primitives and recipes from `@solenne/ui`, and only add new UI building blocks there.

### 11. Product tour safety
Before changing signed-in frontend UI that touches the inbox, sidebar, settings, onboarding completion, or shell navigation, read `docs/product-tour-flow.md` and preserve its entry points, step order, required `data-tour-id` anchors, empty-inbox demo behavior, analytics, and regression checks unless the tour is intentionally redesigned.

---

## When To Update

- Update this file when the web app scaffold changes significantly.
- Update this file when directory-level conventions change.
- Small implementation-only edits do not require updating this file.

<!-- convex-ai-start -->
This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read `convex/_generated/ai/guidelines.md` first** for important guidelines on how to correctly use Convex APIs and patterns. The file contains rules that override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running `npx convex ai-files install`.
<!-- convex-ai-end -->
