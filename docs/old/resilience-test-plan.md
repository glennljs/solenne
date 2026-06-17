# Resilience Test Plan

## Purpose

Solenne is a launched app, so resilience tests should protect the product
contract customers rely on rather than mirror the current implementation. A good
test should fail when a realistic parent workflow breaks, when backend invariants
are violated, or when web and mobile drift in a way that changes user-visible
behavior.

This document is the source of truth for broad resilience coverage across
Convex, shared packages, web, mobile, and future Maestro smoke flows. It should
be updated whenever a journey is added, retired, automated, or intentionally
left manual.

## Testing Philosophy

- Test product contracts first: user-visible outcomes, backend invariants, data
  ownership, cross-device consistency, and backward compatibility.
- Prefer scenario fixtures that describe realistic parent workflows over
  assertions that only restate component internals.
- Keep deterministic unit, package, contract, and integration tests separate
  from installed-app smoke checks.
- Do not use snapshots as the primary guard for behavior. Use them only when the
  rendered structure itself is the contract.
- Keep selectors stable and intentional. Web should prefer visible labels and
  existing `data-tour-id` anchors where the product tour owns the contract.
  Mobile should prefer user-facing text or stable `testID` values intended for
  automation.
- Preserve launched-app compatibility. If a new test exposes ambiguity for
  existing customers, old mobile binaries, migrated records, or browser sessions,
  decide the compatibility behavior before changing production code.

## Journey Map

| Journey | Product contract to protect | Convex | Shared packages | Web | Mobile unit/component | Maestro smoke | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Auth and invites | Users can sign in, verify email, preserve invite handoff, and join only the intended household. | Scenario coverage protects active, stale, missing, revoked, duplicate, unauthenticated, and single-use invite paths. | Invite formatting and status-message coverage lives in `@solenne/invites`. | Route and join-form coverage protects invite handoff, terminal status redirects, and submit failure states. | Native redirect parsing, accept-invite routing, and join-form coverage added. | Planned installed-build smoke. | Partial coverage |
| Onboarding and forwarding | A household can complete or resume forwarding setup without losing state or exposing credentials. | Existing onboarding coverage; expand edge cases. | Shared copy/state helpers only when runtime-neutral. | Existing onboarding route tests; expand realistic resume paths. | Harness ready; add native onboarding tests later. | Planned installed-build smoke. | Infrastructure only |
| Ingestion | Inbound mail is accepted, normalized, deduplicated, capped, and routed to review safely. | Existing focused coverage; add realistic multi-message scenarios. | Email extraction core contract remains shared. | Email list/detail should show processing and review state accurately. | Harness ready; add email screen tests later. | Planned installed-build smoke. | Infrastructure only |
| Inbox review | Pending candidates can be approved, dismissed, edited, assigned, and reflected in actionable sections. | Existing item/inbox coverage; add full candidate lifecycle scenarios. | Inbox grouping and labels belong in `@solenne/items`. | Existing inbox/drawer tests; expand parent workflow cases. | Harness ready; add native inbox tests later. | Planned installed-build smoke. | Infrastructure only |
| Planning lifecycle | Manual and AI-created items can be created, edited, completed, reopened, dismissed, and assigned without stale draft bugs. | Existing lifecycle and authorization coverage protects create, edit, status, dismiss, reopen, and assignment paths. | Planning state, validation, payload, and date-helper coverage lives in `@solenne/planning`. | Existing drawer coverage; expand edit/create/session cases. | Harness ready; add create sheet tests later. | Planned installed-build smoke. | Partial coverage |
| Calendar | Calendar ranges show the right visible items after creation or edits without noisy refresh states. | Existing date-range coverage protects start-only, due-only, dismissed, sorted, and broad-range visibility. | Calendar range, grouping, label, and time-display coverage lives in `@solenne/calendar`. | Existing model tests; expand route behavior. | Harness ready; add calendar screen tests later. | Planned installed-build smoke. | Partial coverage |
| Email detail | Parents can inspect source context, candidate evidence, extraction feedback, and rendered body safely. | Extraction and message state remain backend-owned. | Email extraction contract stays synchronized with evals. | Existing component tests; expand body/evidence cases. | Harness ready; add email detail tests later. | Planned installed-build smoke. | Infrastructure only |
| Settings | Household, notification, connection, copy, and account actions behave consistently across clients. | Preferences and membership authorization stay backend-owned. | Shared options and labels stay runtime-neutral. | Existing settings route tests; expand toggles and error states. | Harness ready; add settings tests later. | Planned installed-build smoke. | Infrastructure only |
| Notifications | User preferences, actor suppression, kill switches, and rendered email content stay consistent. | Existing notification coverage; expand journey-level scenarios. | Template helpers stay backend-local unless runtime-neutral. | Settings should mutate the intended preferences only. | Harness ready; add native settings tests later. | Not first smoke priority. | Infrastructure only |
| Account deletion | Deletion removes user-owned state while preserving shared household data for remaining owners. | Existing account deletion coverage; expand large and partial-failure cases. | No shared package expected. | Account settings should surface irreversible action safely. | Harness ready; add account screen tests later. | Not first smoke priority. | Infrastructure only |
| Caps and backward compatibility | Usage caps, legacy records, and older mobile clients fail gracefully without data loss. | Existing email/image usage cap scenario coverage; expand before tightening schemas or caps. | Shared display helpers should tolerate legacy shapes. | Web should handle capped/error states. | Native usage-card coverage added for unlimited and capped states; expand legacy screen states later. | Release smoke should include old-binary risk notes. | Partial coverage |

## Layer Responsibilities

- Convex tests use `convex-test` and Vitest through `pnpm test:convex`. They
  should protect data ownership, authorization, migrations, idempotency,
  notification behavior, and query/mutation contracts shared by web and mobile.
- Shared package tests use package-local Vitest or Node test runners. They
  should cover pure product rules such as date grouping, planning validation,
  invite messages, and display labels that must stay identical across clients.
- Web tests use React Testing Library through `pnpm test:web`. They should cover
  route-level workflows, user-visible states, mutation arguments, redirects,
  product-tour anchors, and resilient behavior under realistic mocked Convex
  data.
- Mobile tests use Jest with `jest-expo` and React Native Testing Library
  through `pnpm test:mobile`. Test files must live under `apps/mobile/src` and
  must not be placed in `apps/mobile/app`, because Expo Router treats files
  there as routes or layouts.
- Maestro flows live under the top-level `maestro/` directory and target
  installed EAS/internal builds. They should not require app code
  instrumentation and should avoid Expo Go-only commands for release smoke.

## Local Commands

- `pnpm test:convex`: Convex backend tests.
- `pnpm test:web`: signed-in web app tests.
- `pnpm test:mobile`: mobile Jest/React Native Testing Library tests.
- `pnpm test:shared`: deterministic shared package and extraction-contract tests.
- `pnpm test:resilience`: deterministic local resilience suite. This excludes
  Maestro and dev servers.

Before treating a large resilience slice as complete, run `pnpm typecheck`,
`pnpm lint`, `pnpm check:react-singleton`, and the smallest relevant test
command. Use `pnpm test:resilience` when the change crosses multiple layers.

## Future Test Rules

- Start each new test from a user journey or backend invariant written in this
  document.
- Name tests after product behavior, not implementation detail.
- Make fixtures realistic enough to expose edge cases: multi-member households,
  old records, capped usage, duplicate inbound emails, stale invite links,
  timezone boundaries, and old mobile-client payloads.
- Keep flow-specific setup close to the test, but move reusable scenario
  builders into shared test utilities once they are used by more than one layer.
- Do not assert raw email bodies, credentials, tokens, confirmation codes, or
  unsanitized error payloads.
- When a test reveals behavior that could affect existing customers, document
  the intended compatibility behavior before changing production code.
