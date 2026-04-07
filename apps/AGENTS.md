# Apps Directory Instructions

## Purpose

`apps/` contains deployable frontend applications. Each child directory should be treated as a product surface with a clear audience and responsibility boundary.

## App Roles

- `marketing/`: public acquisition site, waitlist flow, pricing/trust pages, and other unauthenticated brand surfaces.
- `web/`: signed-in web product.
- `mobile/`: Expo/native product client.
- `evals/`: local-only internal eval control surface for running and inspecting offline evaluation harnesses.

## Boundaries

- Do not put shared backend logic here; that belongs in `convex/`.
- Do not store canonical product docs here; that belongs in `docs/`.
- Avoid coupling apps to each other through direct imports. Shared code should only be introduced intentionally through a separate shared package later.

## When To Read

- Read this file before creating a new app.
- Read this file before moving functionality between apps.
- Read this file before introducing shared code that affects more than one app.

## When To Update

- Update this file when a new app is added or removed.
- Update this file when the responsibility split between apps changes.
- Update this file when a new cross-app convention is introduced.
- Small implementation-only edits inside one app do not require updating this file unless the app boundary guidance changes.
