# Mobile Release Readiness

This document covers the internal-test release path for the Solenne Expo app in
`apps/mobile`.

## App Identity

- Display name: Solenne.
- Expo owner: `solennelife`.
- Slug: `solenne`.
- URL scheme: `solenne`.
- iOS bundle identifier: `life.solenne.mobile`.
- Android package: `life.solenne.mobile`.
- Public legal URLs:
  - Terms: `https://solenne.life/terms`
  - Privacy: `https://solenne.life/privacy`

The current native version starts at `0.1.0`, with iOS build number `1` and
Android version code `1`.

## Build Profiles

Run these commands from the repository root. Do not start Expo dev servers from
automation; local dev servers are owner-managed.

```sh
pnpm --filter @solenne/mobile exec eas build --profile development --platform ios
pnpm --filter @solenne/mobile exec eas build --profile development --platform android
pnpm --filter @solenne/mobile exec eas build --profile preview --platform ios
pnpm --filter @solenne/mobile exec eas build --profile preview --platform android
```

Profile intent:

- `development`: internal development-client builds. iOS targets simulator
  builds; Android emits an internal APK.
- `preview`: installable internal testing builds.
- `production`: store-bound builds with automatic native build number
  increments.

EAS Update is configured for new `preview` and `production` builds. The app uses
Expo's `fingerprint` runtime-version policy so updates only apply to compatible
native runtimes.

## EAS Updates

Use OTA updates only for JavaScript, styling, copy, and bundled asset changes
that are compatible with the currently installed binary. Native dependency,
plugin, entitlement, SDK, deep-link, permission, or app-config changes still
require a new binary build.

Publish to the internal update channel first:

```sh
pnpm --filter @solenne/mobile exec eas update --channel preview --message "Describe the update" --environment preview
```

After validating the installed preview build with the smoke flow, publish the
same compatible change to production:

```sh
pnpm --filter @solenne/mobile exec eas update --channel production --message "Describe the update" --environment production
```

SDK 55 and later require the `--environment` flag so update bundling uses the
same EAS environment variables as the target build.

## Environment

Internal builds need the same public Expo environment values documented in
`apps/mobile/README.md`:

```sh
EXPO_PUBLIC_CONVEX_URL=https://your-convex-deployment.convex.cloud
EXPO_PUBLIC_AUTH_REDIRECT_SCHEME=solenne
EXPO_PUBLIC_POSTHOG_KEY=phc_your_posthog_key
EXPO_PUBLIC_POSTHOG_HOST=https://g.solenne.life
```

The app shows a missing-configuration screen when `EXPO_PUBLIC_CONVEX_URL` is
absent.

## Internal Store Checklist

Prepare these values before inviting App Store Connect or Play Console testers:

- App name: Solenne.
- Short description: Shared family planning from school emails and household
  updates.
- Support email: confirm the production support inbox before store submission.
- Privacy policy URL: `https://solenne.life/privacy`.
- Terms URL: `https://solenne.life/terms`.
- Reviewer/test notes: include a test account, household setup state, and any
  invite or forwarding prerequisites.
- iOS encryption: `ITSAppUsesNonExemptEncryption` is currently `false`.
- Android data safety: disclose account identifiers, household content entered
  by users, forwarded email-derived content, analytics, and crash/error events.
- Screenshots: capture signed-in Inbox, Calendar, Emails, Settings, onboarding,
  and create/edit sheet states from an internal build.
- Age rating: adults managing household logistics; no child-directed account
  surface is currently shipped.

## Error Reporting

Production logged errors are sanitized through `apps/mobile/src/lib/logger.ts`
and forwarded to PostHog exception capture when PostHog is configured. The app
shell also has a React error boundary for render failures, which records a
sanitized `App render failed` event and shows a retry screen.

Do not log raw email bodies, invite tokens, auth credentials, confirmation
codes, or full error messages in release builds.

## Smoke Flow

Run this on installed iOS and Android internal builds before marking M15
accepted:

1. Launch signed out and open Terms and Privacy from auth.
2. Sign in with a test account.
3. Complete or resume onboarding, including Gmail/forwarding setup links where
   available.
4. Approve an inbox candidate into a planning item.
5. Create a new item from Inbox.
6. Edit an existing item and verify the Calendar reflects the change.
7. Open Calendar, switch range/view, and open an item.
8. Open Emails, inspect an email detail, and submit extraction feedback.
9. Toggle a notification setting.
10. Copy the forwarding address and open Gmail setup from Settings.
11. Sign out and sign back in.
12. Check keyboard avoidance and haptic feel on a physical iOS and Android
    device.

## Rollback

- Bad OTA update: republish the last known-good update to the affected channel,
  roll back the update in EAS if available, or create a fresh binary if the
  failed update exposed a runtime-compatibility issue.
- Bad internal binary: disable tester distribution for that build and create a
  new `preview` build with an incremented native version.
- Bad production binary after store release: pause staged rollout where
  available, submit a fixed production build, and keep backend schema/function
  changes backward-compatible with the previous mobile binary until adoption is
  confirmed.
