# Mobile App Instructions

## Purpose

`apps/mobile` is reserved for the Solenne Expo/mobile client.

## Current Status

- This directory contains the Expo TypeScript foundation for the Solenne mobile client.
- It should remain focused on mobile-native concerns as the signed-in app is migrated from `apps/web`.

## Boundaries

- Public acquisition flows stay in `apps/marketing`.
- Shared backend logic stays in `convex/`.
- Web-specific browser app concerns belong in `apps/web`.

## Local Caution

- Favor patterns that work well for Expo and mobile navigation.
- Do not assume web-only APIs or layouts belong here.
- Do not start Expo/dev servers from automation; the project owner keeps dev servers running.

## Frontend Code Guidelines

- Components should read at a single level of abstraction; extract named subcomponents when JSX becomes deeply nested.
- Extract reusable primitives when a pattern appears twice or when it makes the caller easier to read.
- Keep colors, spacing, radii, typography, and brand values in shared design tokens or mobile-local design constants, not scattered hardcoded values.
- Use Nativewind/Tailwind and token-backed class names for layout and presentation by default. Do not introduce or expand `StyleSheet` usage unless the project owner explicitly confirms the special case first.
- Colocate prop types with the component that owns them. Extract types only when multiple files consume them.
- Prefer composition over prop sprawl; split components when props exceed the natural mobile surface area.
- Use PascalCase component filenames that match their named export. Avoid barrel files except for small design-system indexes.
- Use named arrow function exports for components. Do not use default component exports.
- Keep every component in its own file with only colocated types/helpers. Do not define secondary screen-local, reusable, or styled wrapper components in the same file as another component.
- When a styled native element pattern is reused (for example the same `View` row, slot, pill, or action group), extract it as a named component in its own file instead of reusing the raw style object across component files.
- Mobile primitives should mirror `@solenne/ui` behavior and tokens where possible while using native affordances for sheets, dialogs, pickers, safe areas, and keyboard behavior.
- Before changing signed-in UI that touches inbox, settings, onboarding completion, or shell navigation, read `docs/product-tour-flow.md` and preserve tour anchors or document a deliberate native equivalent.

## When To Read

- Read this file before changing the Expo app foundation or moving mobile-specific functionality into this directory.

## When To Update

- Update this file when the mobile scaffold becomes a real implementation.
- Update this file when mobile-specific conventions, entrypoints, or boundaries change.
- Small implementation-only edits do not require updating this file unless they change directory-level guidance.
