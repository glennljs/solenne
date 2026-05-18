# Maestro Smoke Infrastructure

This directory is reserved for future Maestro smoke flows for the installed
Solenne mobile app. It intentionally contains no flow YAML files yet.

## Scope

Maestro is for installed iOS and Android builds, especially EAS `preview` or
production-like internal builds. Use it for end-to-end smoke checks that are too
expensive or too native-specific for Jest and React Native Testing Library.

Do not use this folder for web tests, Convex tests, or Expo Router component
tests.

## App Targets

Future flows should launch installed builds with `launchApp`:

- iOS bundle id: `life.solenne.mobile`
- Android package name: `life.solenne.mobile`

Do not write first-release smoke flows around Expo Go. Expo Go requires
development links and does not represent the installed internal-build contract
we need to protect before release.

## Required Environment

Future smoke flows should be written so credentials and fixture data come from
environment variables or a local ignored config, not from committed YAML:

- `SOLENNE_MOBILE_TEST_EMAIL`
- `SOLENNE_MOBILE_TEST_PASSWORD`
- `SOLENNE_MOBILE_TEST_HOUSEHOLD`
- `SOLENNE_MOBILE_TEST_FORWARDING_ADDRESS`

Never commit real passwords, invite tokens, auth codes, or raw customer email
content.

## Naming

Use one flow file per product journey when flows are added later:

- `01-auth-sign-in.yaml`
- `02-onboarding-resume.yaml`
- `03-inbox-approve-candidate.yaml`
- `04-planning-create-edit.yaml`
- `05-calendar-open-item.yaml`
- `06-email-detail-feedback.yaml`
- `07-settings-notification-toggle.yaml`

Prefer stable `testID` targets for native-only controls and visible text for
plain user-facing actions. If a new stable target is needed, add it deliberately
in the mobile UI and keep the name product-oriented.

## Running Future Flows

Once flow files exist, the intended local command shape is:

```sh
maestro test maestro/flows
```

Run Maestro manually against an installed internal build. Do not make Maestro
part of `pnpm test:resilience`; that command is reserved for deterministic local
unit, package, contract, and integration suites.
