# Evals App Instructions

## Purpose

`apps/evals` is the local internal dashboard for running and inspecting offline LLM evals.

## Boundaries

- Keep this app local-first. It should work against repo files and local processes, not Convex.
- Do not import UI code directly from sibling apps.
- Treat `evals/` as the source of truth for harness behavior and artifacts.

## Runtime

- The app owns both the browser UI and the small local API used to read run artifacts and spawn eval commands.
- Keep the API intentionally small and local-only.

## When To Update

- Update this file when the runtime model changes significantly.
- Update this file when the app starts handling additional eval suites beyond the current local harnesses.
