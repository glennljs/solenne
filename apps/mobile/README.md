# Solenne Mobile

`apps/mobile` is the Expo client for the signed-in Solenne mobile app.

## Environment

Expo only exposes environment variables prefixed with `EXPO_PUBLIC_` to the app bundle.

Required:

```sh
EXPO_PUBLIC_CONVEX_URL=https://your-convex-deployment.convex.cloud
```

Configured app scheme:

```sh
EXPO_PUBLIC_AUTH_REDIRECT_SCHEME=solenne
```

Optional analytics values for the native PostHog integration:

```sh
EXPO_PUBLIC_POSTHOG_KEY=phc_your_posthog_key
EXPO_PUBLIC_POSTHOG_HOST=https://g.solenne.life
```

The app renders a clear configuration screen when `EXPO_PUBLIC_CONVEX_URL`
is missing instead of starting with an undefined backend URL.

## Scripts

```sh
pnpm --filter @solenne/mobile start
pnpm --filter @solenne/mobile ios
pnpm --filter @solenne/mobile android
pnpm --filter @solenne/mobile build:dev:ios
pnpm --filter @solenne/mobile build:dev:android
pnpm --filter @solenne/mobile typecheck
```

Do not start Expo from automation in this repo; the project owner keeps dev
servers running locally.

The `build:dev:*` scripts create EAS development-client builds using
`apps/mobile/eas.json`. The default iOS profile targets the simulator and the
default Android profile emits an internal APK.

Archived release readiness, internal testing metadata, smoke coverage, and
rollback procedures are available in
[`../../docs/old/mobile-release.md`](../../docs/old/mobile-release.md).
