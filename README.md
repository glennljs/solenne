# Solenne

Solenne is organized as a small `pnpm` workspace with a shared Convex backend.

## Structure

- `apps/marketing`: public marketing site and waitlist flow
- `apps/web`: signed-in web app scaffold
- `apps/mobile`: Expo/mobile scaffold
- `convex/`: shared backend and data model
- `packages/`: shared runtime-neutral packages used across backend and tooling
- `docs/`: active docs and archived planning material
- `evals/`: standalone evaluation harnesses and fixture corpora
- `prototype/`: static reference prototypes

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
