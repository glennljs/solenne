# Marketing App Instructions

## Purpose

`apps/marketing` owns the public Solenne website. It is responsible for acquisition, messaging, waitlist capture, and public trust/legal pages.

## What Belongs Here

- Public landing pages and conversion flows.
- Waitlist UI and other unauthenticated Convex-backed public interactions.
- Marketing-only layout, copy, and assets.

## What Does Not Belong Here

- Signed-in product workflows, household app state, or internal product navigation.
- Backend business logic beyond calling public Convex functions.
- Canonical product documentation.

## Local Conventions

- This app reads Vite env values from the repo root via `vite.config.ts`.
- Keep this app optimized for public-site concerns: clarity, performance, and low auth complexity.
- If a feature is only meaningful after sign-in, it likely belongs in `apps/web`, not here.

## When To Read

- Read this file before adding public-site routes, waitlist flows, or shared app config that affects marketing.
- Read this file before moving code between `marketing` and another app.

## When To Update

- Update this file when the role of the marketing app changes.
- Update this file when its runtime conventions, env assumptions, or public/product boundary changes.
- Update this file when major subdirectories are added or removed.
- Small component or copy edits do not require updating this file unless they change directory-level guidance.
