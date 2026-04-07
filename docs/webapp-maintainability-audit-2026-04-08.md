# Web App Maintainability Audit

Date: 2026-04-08

Scope:
- `apps/web`
- `convex`
- shared runtime touched by the web app

Method:
- Read-only code audit on the main agent
- Parallel subagent review for security, optimization, and code smells across frontend and backend slices
- Local verification with existing typecheck and test suites

Verification run:
- `pnpm --filter @solenne/web typecheck`
- `pnpm --filter @solenne/web test`
- `pnpm exec tsc --project convex/tsconfig.json --noEmit`
- `pnpm exec vitest run`
- `pnpm audit --audit-level high`

Reference best practices used during the review:
- React: keep components pure and avoid Effects for derived state
- Convex: prefer index-driven reads, bounded queries, and batched continuation for large deletes
- OWASP: validate redirect targets, minimize bearer-secret exposure, keep authorization checks server-side

## Summary

The repo is in decent shape on basic correctness: typecheck passes, existing tests pass, and the backend generally enforces authorization server-side. The main maintainability risks are structural rather than syntax-level:

- read amplification and scaling ceilings in Convex queries
- large mixed-responsibility modules on both frontend and backend
- effect-driven client state synchronization in auth and form flows
- a small number of concrete security issues around redirect trust, invite-token exposure, telemetry hygiene, and dependency patching

## Findings

### P1

#### 1. Item queries fan out across status buckets, then merge and sort in memory

Area: Optimization, correctness risk

Files:
- `convex/items.ts:100`
- `convex/items.ts:117`
- `convex/items.ts:171`

Why it matters:
- `listByHousehold` runs four separate indexed reads and flattens them.
- `listByHouseholdAndDateRange` runs eight separate indexed reads, then dedupes and sorts in memory.
- Each bucket is capped independently before global sorting, so the result can become wrong as data grows.

Impact:
- avoidable read amplification
- silent truncation once one status bucket gets busy
- more expensive dashboard and calendar reads than the product model really requires

Suggested direction:
- introduce a query keyed around `householdId + primaryDateAt`
- encode visibility into one read path instead of fanning out by status

#### 2. `PlanningItemDrawer` is too large and reactive updates can wipe in-progress edits

Area: Maintainability, UX risk

Files:
- `apps/web/src/components/planning/PlanningItemDrawer.tsx:253`
- `apps/web/src/components/planning/PlanningItemDrawer.tsx:287`
- `apps/web/src/components/planning/PlanningItemDrawer.tsx:296`

Why it matters:
- the component is 934 lines long
- it owns fetch orchestration, normalization, validation, local draft state, action handling, and rendering for `candidate`, `item`, and `create`
- local state is reset when the reactive record version changes, not just when the user opens a different record

Impact:
- a background Convex update can destroy a user’s draft
- changes in one mode can easily regress another
- targeted tests provide less confidence because too many responsibilities are coupled

Suggested direction:
- split record loading, draft initialization, and rendering into separate components/hooks
- initialize local draft state on identity change, not on every reactive record update

#### 3. Account deletion performs full cascades inside a single mutation

Area: Optimization, reliability risk

Files:
- `convex/users.ts:35`
- `convex/lib/account_deletion.ts:6`

Why it matters:
- `users.deleteAccount` can invoke whole-household deletion
- `deleteHouseholdCascade` batch-loads rows but still completes inside one transaction
- Convex guidance for large deletes is to process a batch and reschedule continuation

Impact:
- larger tenants will eventually hit transaction limits
- failure mode is “delete doesn’t finish” instead of graceful continuation

Suggested direction:
- convert account and household deletion into scheduled batched continuation

#### 4. Auth redirect behavior is split across multiple client-side state machines

Area: Maintainability

Files:
- `apps/web/src/routes/_auth.tsx:15`
- `apps/web/src/routes/sign-in.tsx:24`
- `apps/web/src/routes/sign-up.tsx:24`
- `apps/web/src/lib/useAuthCompletionRedirect.ts:24`

Why it matters:
- redirect intent lives in URL search params, session storage, component state, and effects
- sign-in and sign-up each re-implement nearly the same synchronization logic

Impact:
- small auth-routing changes can break only one branch
- tests need heavy mocking because behavior is encoded imperatively rather than declaratively

Suggested direction:
- collapse redirect intent into one shared abstraction
- prefer route state plus one fallback source, not route state plus mirrored local state plus storage plus effects

#### 5. `gmail_actions.ts` is a backend god module

Area: Maintainability

Files:
- `convex/gmail_actions.ts`

Why it matters:
- the file is 1,141 lines long
- it mixes env helpers, token crypto, raw Gmail API client code, message parsing, sync orchestration, OAuth callback handling, Pub/Sub handling, cron recovery, and user-facing actions

Impact:
- invariants are hard to see
- regression surface is large
- there is no dedicated focused test file for the whole Gmail action surface

Suggested direction:
- split by responsibility: OAuth, Gmail client, message normalization, sync orchestration, webhook handling, and user controls

### P2

#### 6. The web app depends on a Vite version with published high-severity dev-server advisories

Area: Security, dependencies

Files:
- `apps/web/package.json:42`

Evidence:
- `pnpm list vite -r --depth 0` resolved `vite 8.0.3` for `@solenne/web`
- `pnpm audit --audit-level high` flagged the Vite line

Relevant advisories:
- [GHSA-v2wj-q39q-566r](https://github.com/advisories/GHSA-v2wj-q39q-566r)
- [GHSA-p9ff-h696-f583](https://github.com/advisories/GHSA-p9ff-h696-f583)

Why it matters:
- these are dev-server issues, not production bundle issues
- they still matter in shared or exposed dev environments

Suggested direction:
- upgrade Vite to a patched release across the workspace

#### 7. Invite bearer tokens are propagated through URLs and persisted in `sessionStorage`

Area: Security

Files:
- `apps/web/src/routes/_auth.tsx:18`
- `apps/web/src/routes/_auth.tsx:25`
- `apps/web/src/lib/authRedirectState.ts:27`
- `apps/web/src/lib/authRedirectState.ts:45`
- `apps/web/src/routes/sign-in.tsx:43`
- `apps/web/src/routes/sign-up.tsx:43`
- `apps/web/src/lib/useAuthCompletionRedirect.ts:28`

Why it matters:
- invite tokens are bearer secrets
- they live in copied URLs, browser history, and same-origin-readable storage longer than necessary

Impact:
- broader leakage surface without any product benefit once redirect intent is established

Suggested direction:
- stop persisting raw tokens in browser storage
- exchange token for a short-lived server-side redirect handle if post-auth carryover is required

#### 8. Gmail OAuth stores and replays an unvalidated `redirectTo`

Area: Security

Files:
- `convex/gmail_actions.ts:654`
- `convex/gmail_actions.ts:673`
- `convex/gmail_actions.ts:807`

Why it matters:
- the action accepts any string as `redirectTo`
- the callback later redirects to it after OAuth succeeds

Impact:
- authenticated open-redirect behavior
- fragile trust boundary if this parameter is ever reused or exposed differently

Suggested direction:
- allow only relative in-app paths or an explicit allowlist of first-party origins

#### 9. `getMembersWithUsers` is an N+1 read pattern

Area: Optimization

Files:
- `convex/household_members.ts:16`
- `convex/household_members.ts:24`

Why it matters:
- reads up to 100 membership rows
- then does one `ctx.db.get` per member

Impact:
- linear read amplification on a frequently used surface

Suggested direction:
- denormalize the small profile fields needed for membership display
- or restructure the read model to avoid per-row lookups

#### 10. `ProfileSection` resets the form on every reactive `user` update

Area: Code smell, UX risk

Files:
- `apps/web/src/components/routes/settings/ProfileSection.tsx:45`

Why it matters:
- Convex queries can re-emit for reasons unrelated to the local form
- `reset(...)` runs whenever `user` changes

Impact:
- in-progress edits can be lost
- unnecessary rerenders of the full form and timezone selector

Suggested direction:
- initialize once on first load
- or only reset while pristine / after successful submit

#### 11. Onboarding tab choice has two sources of truth

Area: Code smell

Files:
- `apps/web/src/routes/_auth/onboarding.tsx:24`
- `apps/web/src/routes/_auth/onboarding.tsx:26`
- `apps/web/src/routes/_auth/onboarding.tsx:61`

Why it matters:
- route search params say whether a token is present
- local state separately decides whether the page shows the create or join tab

Impact:
- UI can drift from URL intent if search params change without remounting

Suggested direction:
- derive the active tab from route state, or synchronize explicitly in one place

#### 12. Sign-in and sign-up duplicate fragile redirect-state logic

Area: Maintainability

Files:
- `apps/web/src/routes/sign-in.tsx:24`
- `apps/web/src/routes/sign-up.tsx:24`

Why it matters:
- the two files are near-mirror copies
- auth flow changes now require duplicated updates in the most brittle part of the app

Impact:
- drift risk
- auth-only regressions from fixing one file but not the other

Suggested direction:
- extract a shared auth form / redirect-state hook

#### 13. `getCurrentHouseholdConnection` scans all sources and queries per source

Area: Optimization

Files:
- `convex/gmail.ts:68`
- `convex/gmail.ts:74`
- `convex/gmail.ts:81`

Why it matters:
- it iterates all household sources, filters `kind !== "gmail"` in code, then loads account state per Gmail source

Impact:
- inefficient now
- obscures the effective invariant that the app expects one Gmail connection per household

Suggested direction:
- query the Gmail source directly with `by_householdId_and_kind`

#### 14. Waitlist count becomes inaccurate above 500 rows

Area: Optimization, correctness risk

Files:
- `convex/waitlist.ts:8`

Why it matters:
- `getWaitlistCount` reads `take(500)` and returns `length`

Impact:
- count silently tops out
- avoidable reads on each request

Suggested direction:
- maintain a denormalized counter

#### 15. Gmail initial sync processes messages strictly serially

Area: Optimization

Files:
- `convex/gmail_actions.ts` (sync loop around message fetch, upsert, and ingestion scheduling)

Why it matters:
- the sync path fetches each Gmail message and performs Convex writes one by one
- the configured initial-sync ceiling is still large enough for this to become a long critical path

Impact:
- slow catch-up and recovery
- long-running action paths

Suggested direction:
- use bounded concurrency or chunked scheduling while keeping writes idempotent

#### 16. Account deletion mixes policy logic with hand-maintained table cascade logic

Area: Maintainability

Files:
- `convex/users.ts:35`
- `convex/lib/account_deletion.ts:124`

Why it matters:
- the deletion path embeds business decisions and a long list of table-specific deleters in one area

Impact:
- new schema additions can leave orphaned data if this path is not updated
- hard to audit completeness

Suggested direction:
- isolate policy from deletion execution
- reduce hidden coupling between schema evolution and deletion correctness

#### 17. Message normalization is duplicated between Gmail and Resend ingestion

Area: Maintainability

Files:
- `convex/gmail_actions.ts:421`
- `convex/resend_actions.ts:172`

Why it matters:
- both providers build the same downstream message shape with separate parsing, truncation, snippet, and attachment logic

Impact:
- drift risk
- behavior changes have to be applied twice

Suggested direction:
- extract shared normalization primitives or a shared normalized-message contract helper

### P3

#### 18. Production error reporting ships unsanitized context to PostHog

Area: Security, telemetry hygiene

Files:
- `apps/web/src/lib/logger.ts:19`
- `apps/web/src/components/ErrorBoundary.tsx:18`

Why it matters:
- raw error messages and component stacks are sent to a third-party analytics sink in production

Impact:
- future server or UI error messages may leak emails, tokens, or operational detail
- noisy component stacks reduce signal while increasing disclosure

Suggested direction:
- sanitize exception payloads
- send structured error codes instead of raw messages where possible

#### 19. Invite email HTML interpolates unescaped user-controlled values

Area: Security, correctness risk

Files:
- `convex/email.ts:27`
- `convex/email.ts:28`

Why it matters:
- `householdName`, `inviterName`, and `token` are interpolated directly into HTML

Impact:
- email-client rendering issues
- possible HTML injection inside email content

Suggested direction:
- HTML-escape interpolated values or switch to a templating path that escapes by default

#### 20. `CandidateReviewSection` uses an avoidable reconciliation effect

Area: Code smell

Files:
- `apps/web/src/components/routes/dashboard/CandidateReviewSection.tsx:61`
- `apps/web/src/components/routes/dashboard/CandidateReviewSection.tsx:66`

Why it matters:
- `selectedCandidate` is already derivable from `candidates` and `selectedCandidateId`
- an extra effect runs just to clear invalid selection

Impact:
- avoidable extra commit
- more effect-driven state than necessary

Suggested direction:
- make drawer openness depend on `selectedCandidate !== null`
- or clear selection in the action flow that removes the candidate

#### 21. Item and candidate edit normalization is duplicated

Area: Maintainability

Files:
- `convex/items.ts:10`
- `convex/items.ts:51`
- `convex/ingestion.ts:18`
- `convex/ingestion.ts:58`

Why it matters:
- validators, optional-string normalization, and patch-building logic are reimplemented separately for manual items and extraction candidates

Impact:
- field semantics can drift over time
- simple product changes require touching both files carefully

Suggested direction:
- extract shared field normalization helpers for planning records

## Testing Gaps

- No focused end-to-end coverage for the full auth redirect lifecycle across `/_auth`, sign-in/sign-up, and post-auth navigation.
- No explicit tests proving invite tokens are cleared from browser-visible surfaces quickly.
- No targeted scale tests for large households, large item sets, or long Gmail initial sync batches.
- No explicit tests around telemetry scrubbing before data reaches PostHog.
- No dedicated focused test file around Gmail action flows despite the size and criticality of that integration.

## Notes

- I did not find a direct client-side auth bypass.
- I did not find DOM XSS from `dangerouslySetInnerHTML` or attacker-controlled `innerHTML`.
- Webhook verification looked materially better than the rest of the security surface:
  - Gmail Pub/Sub verifies the bearer JWT before accepting pushes in `convex/gmail_actions.ts:938`.
  - Resend inbound email verifies HMAC signatures and timestamp tolerance in `convex/resend_http.ts:53`.

## Sources

- [React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
- [React: Keeping Components Pure](https://react.dev/learn/keeping-components-pure)
- [Convex React docs](https://docs.convex.dev/client/react/)
- [TanStack Router navigation](https://tanstack.com/router/v1/docs/guide/navigation)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP Unvalidated Redirects and Forwards Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html)
- [Google Cloud Pub/Sub push authentication](https://docs.cloud.google.com/pubsub/docs/authenticate-push-subscriptions)
- [GitHub Advisory: GHSA-v2wj-q39q-566r](https://github.com/advisories/GHSA-v2wj-q39q-566r)
- [GitHub Advisory: GHSA-p9ff-h696-f583](https://github.com/advisories/GHSA-p9ff-h696-f583)
