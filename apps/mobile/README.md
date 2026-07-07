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

Optional Meta App Events values for iOS App Promotion campaigns:

```sh
EXPO_PUBLIC_META_APP_ID=1007372601872821
EXPO_PUBLIC_META_CLIENT_TOKEN=your_meta_client_token
```

When both Meta values are present at build time, `app.config.ts` adds the
`react-native-fbsdk-next` config plugin with automatic app events enabled and
advertiser ID collection disabled. The app does not request iOS App Tracking
Transparency permission in this setup.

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

## Meta App Events Checklist

1. Set `EXPO_PUBLIC_META_APP_ID` and `EXPO_PUBLIC_META_CLIENT_TOKEN` in the EAS
   environment used for the iOS preview or production build.
2. Create a new iOS build. Native SDK/plugin changes affect the Expo
   fingerprint runtime version, so an OTA update is not enough.
3. Install the build and open Solenne once.
4. In Meta Events Manager, verify app ID `1007372601872821` receives app events.
5. Retry the Ads Manager App Promotion draft for ad account `58117324`, select
   Apple App Store and `Solenne: Family Calendar`, and confirm the promoted
   object validation error is gone before publishing.
6. Review App Store Connect privacy labels before release because Meta app
   events are sent even though IDFA collection and the ATT prompt are disabled.

Archived release readiness, internal testing metadata, smoke coverage, and
rollback procedures are available in
[`../../docs/old/mobile-release.md`](../../docs/old/mobile-release.md).
