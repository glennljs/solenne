# Solenne Root Instructions

## Purpose

This file defines the repo-level structure and ownership rules for the Solenne monorepo. Read it before making cross-directory changes or introducing new top-level directories.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

## Constituional Instructions

From here on out, treat Solenne as a launched app. As such we must always prioritise uptime, backward compatibility and 0 regressions. When implementing a feature, if there is ambiguity on what to do for existing customers/screens etc. to maintain backward compatibility, ALWAYS ask for guidance instead of assuming.

Do not run dev servers to test implementations, I am always running dev servers on the background.

## Monorepo Structure

- `apps/`: deployable frontends.
  `marketing` owns the public site and public trust/legal pages.
  `web` owns the future signed-in browser client.
  `mobile` owns the future Expo/native client.
  `evals` owns the local internal dashboard for controlling and inspecting offline LLM evaluation runs.
- `convex/`: shared backend, schema, and Convex function surface used by marketing, web, and mobile.
- `packages/`: runtime-neutral shared packages that can be consumed by Convex code, tooling, and offline harnesses.
- `docs/`: canonical active documentation and archived planning material.
- `evals/`: standalone offline evaluation harnesses, synthetic corpora, and model-selection tooling. These do not define production runtime behavior.
- `maestro/`: future installed-mobile-app smoke flow documentation and flow files for Maestro.
- `prototype/`: static HTML prototypes and reference artifacts. These are not the live app.
- `constants/`: shared constant variables
- root config files: workspace-wide tooling, formatting, TypeScript base config, shared env defaults, and deployment config such as `netlify.toml`.

## What Belongs Here

- Workspace-wide tooling and config such as `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `biome.json`, `tsconfig.base.json`, `.env.example`, `netlify.toml`, and repo-level docs like `README.md`.
- Runtime-neutral shared packages under `packages/` that are intentionally consumed by multiple top-level directories.
- Cross-cutting structural guidance that affects multiple top-level directories.

## React Dependency Safety

React and React DOM are singleton runtime dependencies for browser apps. Changes to `react`, `react-dom`, `react-native`, Expo, Vite, `@vitejs/plugin-react`, or shared UI package metadata can affect multiple apps even when the code change is isolated to one workspace.

- Vite React apps must configure `resolve.dedupe` for `react` and `react-dom`.
- Browser apps currently use `react@19.2.4` and `react-dom@19.2.4`.
- Mobile currently uses Expo-compatible `react@19.2.3` (Expo SDK 57); do not bump it to match browser apps unless Expo supports that version.
- `@solenne/ui` must keep `react` and `react-dom` out of normal `dependencies`; use peer dependencies plus dev dependencies instead.
- Mobile may import `@solenne/ui/tokens`, but must not import the React component entrypoint `@solenne/ui`.
- After dependency or Vite config changes touching these packages, run `pnpm check:react-singleton` and the relevant typechecks before handing off.

## What Does Not Belong Here

- App-specific implementation details that belong in an app-local `AGENTS.md`.
- Backend-specific API rules that belong in `convex/AGENTS.md`.
- Product or design docs that belong in `docs/`.

## When To Read

- Read this file before changing repo structure, workspace config, shared scripts, or moving code/docs between top-level directories.
- Read this file before adding a new app, package, service, or top-level folder.

## When To Update

- Update this file when the monorepo structure changes.
- Update this file when top-level directory responsibilities change.
- Update this file when root tooling, workspace conventions, or shared env expectations change.
- Small implementation-only edits inside a single subtree do not require updating this file unless they change directory-level guidance.
