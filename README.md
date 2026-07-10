# Solenne

Solenne is organized as a small `pnpm` workspace with a shared Convex backend.

## Structure

- `apps/marketing`: public acquisition, pricing, trust/legal, support, and blog site
- `apps/web`: signed-in browser product
- `apps/mobile`: Expo/native product for iOS and Android
- `apps/evals`: local internal dashboard for offline LLM evaluations
- `convex/`: shared backend and data model
- `packages/`: shared runtime-neutral product, UI, and tooling contracts
- `docs/`: active docs and archived planning material
- `evals/`: standalone evaluation harnesses and fixture corpora
- `maestro/`: future installed-app smoke-flow contract
- `marketing-prototype/`: historical static marketing reference

## Project Wiki

Open [`docs/wiki/index.html`](docs/wiki/index.html) directly in a browser for the
comprehensive product and engineering reference. It covers product decisions,
features and platform status, architecture, data model, backend APIs, web,
mobile, marketing, billing, notifications, security, operations, tests/evals,
roadmap, and developer onboarding.

## Commands

- `pnpm dev`: run the marketing app
- `pnpm build`: build the marketing app
- `pnpm preview`: preview the marketing build
- `pnpm convex:dev`: run the Convex dev backend
- `pnpm eval:email`: run the standalone email extraction eval harness
- `pnpm test:email-contract`: run shared email extraction contract tests
- `pnpm test:eval:email`: run harness validation and scoring tests
- `pnpm lint`: run Biome across the repo
- `pnpm format`: format the repo with Biome

## Environment

The marketing app reads its Vite environment from the repo root. Copy `.env.example` to `.env` and set the Convex values for your deployment.
