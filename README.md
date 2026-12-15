# Solenne

Solenne is a shared family calendar and task planner. Families can forward school
and activity emails, review suggested events and tasks, and add them to a shared
household calendar and task list.

[Solenne website](https://solenne.life) · [Project wiki](docs/wiki/index.html) · [Developer onboarding](docs/wiki/onboarding.html)

## Local setup

Use Node.js 22 and pnpm 10, the versions used by the repository's GitHub workflows.
From the repository root:

```sh
pnpm install --frozen-lockfile
cp -n .env.example .env.local
```

1. Select a development Convex deployment using `CONVEX_DEPLOYMENT`. Set
   `VITE_CONVEX_URL` in the root `.env.local` for the marketing and web apps.
2. For the mobile app, set `EXPO_PUBLIC_CONVEX_URL` in `apps/mobile/.env`. Use
   the same development deployment as the web app. See the [mobile setup
   guide](apps/mobile/README.md) for native development builds and optional
   configuration.
3. Configure backend credentials on the development Convex deployment. Treat
   `VITE_*` and `EXPO_PUBLIC_*` values as public because they ship in client
   bundles. Use the [environment template](.env.example) and the [environment
   reference](docs/wiki/reference.html) to identify the settings your feature needs.

Use the existing development servers when they are already running. The
workspace entry points are:

| Command | Purpose |
| --- | --- |
| `pnpm dev:marketing` | Run the public marketing site. `pnpm dev` is an alias. |
| `pnpm dev:web` | Run the signed-in web app. |
| `pnpm dev:mobile` | Start Expo for the mobile app. |
| `pnpm dev:evals` | Run the internal evaluation dashboard locally. |
| `pnpm convex:dev` | Sync backend functions to the selected Convex development deployment. |

## Repository layout

| Path | Owns |
| --- | --- |
| [apps/marketing](apps/marketing) | Public site, pricing, support, legal pages, and blog |
| [apps/web](apps/web) | Signed-in browser app |
| [apps/mobile](apps/mobile) | Expo app for iOS and Android |
| [apps/evals](apps/evals) | Local dashboard for offline LLM evaluations |
| [convex](convex) | Backend functions, schema, and integrations |
| [packages](packages) | Shared product logic, types, and UI |
| [evals](evals) | Standalone evaluation harnesses and fixtures |
| [docs](docs) | Project wiki, product and engineering docs, and archived plans |
| [maestro](maestro) | Installed-app smoke test documentation |
| [marketing-prototype](marketing-prototype) | Static marketing prototypes |

## Verification

```sh
pnpm lint
pnpm typecheck
pnpm check:react-singleton
pnpm test:resilience
```

`pnpm test:resilience` runs the Convex, web, shared package, eval, and mobile
checks. For targeted runs, use `pnpm test:convex`, `pnpm test:web`,
`pnpm test:shared`, or `pnpm test:mobile`. See the [testing and eval
guide](docs/wiki/testing-evals.html) for fixture and model-evaluation workflows.

Use `pnpm build:marketing`, `pnpm build:web`, or `pnpm build:evals` to build an
individual browser app. `pnpm build` builds the public marketing site.

## Contributing

Read [AGENTS.md](AGENTS.md) and any directory-specific instructions before
editing. Solenne is a launched app, so preserve existing customer behavior and
verify changes against the clients that use them. For backend work, also read
the [Convex guidelines](convex/_generated/ai/guidelines.md).
