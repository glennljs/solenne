# PRD: Natural-Language Usage of Solenne

> **Scope:** backend feature plan + technical spec. No visual design. *Behavioral* contracts that
> the backend must guarantee (return shapes, status codes, state transitions, confirmation flow)
> **are** in scope.
>
> **Revision note:** this replaces the earlier single-doc memo. It is split into three sequenced
> PRDs, makes **all assistant writes confirmation-backed**, defines an **idempotent op-key usage
> meter**, and adds launched-app controls (feature flags, migrations, account-deletion, audit runs,
> rollback). Direction unchanged: reuse `@solenne/email-extraction-core`, quick-create is
> parse-then-confirm, the assistant uses the Convex Agent component.

---

## 0. Program overview

### 0.1 Problem

Today the only ways to create an item are (a) inbound **email** (LLM pipeline → review queue →
`items`) and (b) the **manual form** (`items.create`, `origin:"manual"`). There is no
type-a-sentence capture and no conversational control, despite every building block already
existing (`buildExtractionPrompt`, `getExtractionResponseSchema`, `resolveCandidateTiming`, item
taxonomy, validators).

### 0.2 The split (sequenced)


| PRD                             | Deliverable                                                                                                                                                           | Depends on                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| **A — NL Quick-Create**         | `quickCreate.parse` (parse-then-confirm) **+** the new idempotent AI usage meter *infrastructure* (first consumer = `nlCreate`) **+** `items.ts` core-helper refactor | —                                   |
| **B — Unified meter migration** | Migrate the **live email** (later image) metering off `householdEmailUsage` onto the unified meter + backfill                                                         | A (meter infra)                     |
| **C — In-app Assistant**        | Convex Agent component; read tools first, then **confirmation-backed** write tools via `assistantProposals`; metered as `chatTurn`                                    | A (parser + meter), helper refactor |


Ship A first (self-contained, shippable). B is the regression-sensitive consolidation and can land
independently after A. C reuses A's parser and meter. **The meter is designed unified from day one
(via a `kind` discriminator) but adopted incrementally** — A meters `nlCreate`, B migrates
`emailExtraction`, C adds `chatTurn`.

### 0.3 Launched-app principles (apply to all three PRDs)

- **Every new table** gets account/household **deletion steps** (§1.5) and, where it adds columns,
a **backfill migration** (`@convex-dev/migrations`, already installed).
- **Every AI feature is behind a feature flag** and has a **rollback** (§1.6).
- **All metering is idempotent** via op-keys (§1.1) — retries/failures never leak or double-count.
- **All assistant mutations are confirmation-backed** (§4.3) — nothing the model decides writes
without an explicit user confirm in v1.
- **No behavior change to email ingestion**; B only swaps its metering call sites.

### 0.4 Reuse map (do not rebuild)


| Concern                                                    | Symbol                                                                          | Path                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Taxonomy / actionability                                   | `ITEM_TYPES`, `ACTIONABILITY_VALUES`, `normalizeActionability`                  | `packages/email-extraction-core/shared.js`, `convex/lib/actionability.ts` |
| Parse / dedupe                                             | `parseExtractionResponse`, `dedupeCandidates`                                   | package + `convex/lib/email_extraction.ts`                                |
| Timing resolve                                             | `resolveCandidateTiming` / `resolveExtractedCandidateTiming`                    | `…/shared.js`, `convex/lib/email_timing.ts`                               |
| Normalize + validate                                       | `normalizeEditablePlanningRecordFields`, `validateEditablePlanningRecordTiming` | `convex/lib/editable_planning_record.ts`                                  |
| Provider call (fetch + JSON schema, timeout, raw-log flag) | `getOpenRouterProvider` pattern                                                 | `convex/ingestion_actions.ts`                                             |
| Run/audit record shape                                     | `messageExtractionRuns` table                                                   | `convex/schema.ts:299`                                                    |
| Idempotent metering pattern                                | reserve/complete/release                                                        | `convex/email_usage.ts`                                                   |
| Persist + CRUD                                             | `items.create/update/setStatus/assign/dismiss`, list/get                        | `convex/items.ts`                                                         |
| Auth / scope                                               | `requireUser`, `requireHouseholdMember`                                         | `convex/lib/helpers.ts`                                                   |
| Active household / viewer                                  | `users.defaultHouseholdId`, `users.getCurrentUser`                              | `convex/users.ts`                                                         |
| Deletion step-machine                                      | `deleteAccountSteps`, `deleteHouseholdSteps`, plan arrays                       | `convex/lib/account_deletion.ts`                                          |


---

## 1. Cross-cutting design (shared by A/B/C)

### 1.1 Idempotent AI usage meter — *the* metering model

**Why a new model:** email metering is idempotent only because reservation state is stored **on the
`messages` doc** (`usagePeriod/usageReservedAt/usageCountedAt`; guards at `email_usage.ts:92-120,165`)
and the API **requires `messageId`** (`email_usage.ts:71`). NL-create and chat turns have **no
equivalent durable entity**, so naive reserve/complete would leak reservations on retry/failure and
double-count. We attach idempotency to an **operation key** instead of an entity.

**Tables**

- `householdAiUsage` (fast cap-state aggregate; mirrors `householdEmailUsage`):
`{ householdId, period, reservedUnits, completedUnits, createdAt, updatedAt }`
  - optional fixed-key per-kind breakdown (`emailUnits/nlCreateUnits/chatUnits`) for dashboards.
  Index `by_householdId_and_period`.
- `aiUsageReservations` (idempotent ledger — the new part):
`{ opKey, householdId, period, kind, units, status: "reserved"|"counted"|"released",    reservedAt, countedAt?, releasedAt? }`.
Indexes: `by_opKey` (**uniqueness = idempotency**), `by_householdId_and_period`,
`by_householdId_and_status` (cleanup).

`**households.aiUsageCap`**: `v.union(v.literal("unlimited"), v.number())`, **default `"unlimited"`**
(no surprise limits for existing households).

`**convex/ai_usage.ts**` (generic, op-key based):

- `AiUsageKind = "emailExtraction" | "nlCreate" | "chatTurn"` (extensible).
- `reserve({ householdId, kind, units, opKey, nowTs })`:
lookup `by_opKey`; if `counted`/`reserved` → return `{reserved:true}` (idempotent no-op); else
check cap vs `householdAiUsage`; if over → `{reserved:false, meter}`; else insert reservation
(`reserved`) + bump `reservedUnits`.
- `complete({ opKey, nowTs })`: if missing/`counted` → no-op; if `reserved` → `counted`, move units
reserved→completed.
- `release({ opKey, nowTs })`: if `reserved` → `released`, decrement reserved.
- `getHouseholdAiUsage(householdId)` query for the cap meter (mirrors `getHouseholdEmailUsage`).

**Op-key conventions:** email `email:{messageId}`; NL `nlCreate:{quickCreateRunId}`; chat
`chatTurn:{threadId}:{assistantMessageId}`. These make every reserve/complete/release replay-safe.

**Unit definition (cost vs risk — issue #4).** Two independent layers:

1. **Quota (user-facing):** `units` are **weighted action units** per period. v1 weights:
  `emailExtraction=1/message`, `nlCreate=1/parse`, `chatTurn=1/user-visible turn`. The cap
   (`aiUsageCap`) is on units/period/household. `units` is a number, so we can switch to
   token-weighted later without schema change.
2. **Per-turn hard safety caps (cost containment):** a single chat turn may fan out into multiple
  model calls/tool steps, so independently bound it with `maxSteps`, `maxOutputTokens`, and input
   length (§1.2). A "1-unit" turn can never be unbounded.
3. **Token telemetry (observability only):** record real token usage via the Agent
  `usageHandler` into a lightweight `aiUsageEvents` log (not the cap) for cost analysis.

### 1.2 Provider config, limits, failure shape, logging

- `**convex/lib/ai_provider.ts`**: resolve provider/model/baseURL/timeout from env (DRY over
`ingestion_actions.ts`). Default provider **OpenRouter** (existing `OPENROUTER_API_KEY`).
- **Models:** parsing reuses the cheap `OPENROUTER_MODEL` (raw fetch + JSON schema). The **agent
needs a stronger tool-calling model** → new `ASSISTANT_MODEL` (via `@openrouter/ai-sdk-provider`,
which the Agent component's AI-SDK base requires).
- **Limits:** `NL_MAX_INPUT_LENGTH` (≈2,000 chars; reuse `MAX_EXTRACTION_INPUT_LENGTH=12_000` only
as the hard ceiling), `NL_MAX_DRAFTS` (≈10; email uses `slice(0,25)`), request timeout reuses
`EMAIL_EXTRACTION_TIMEOUT_MS`.
- **Failure shape:** provider/parse failures return a **typed result**, never an uncaught throw to
the client: `{ status: "error", code: "provider_failed"|"parse_failed"|"timeout" }`. On failure
the action **releases the reservation** (op-key) before returning.
- **Logging:** structured `[nl-create]` / `[assistant]` logs (mirror `[email-extraction]`); raw
model output only behind an opt-in flag like `EMAIL_EXTRACTION_LOG_RAW_RESPONSE`.

### 1.3 Origin labeling (issue #5)

Add optional `**items.createdVia`**:
`v.union("emailExtraction","nlQuickCreate","assistant","manual")` (additive, optional). Keep
`origin:"ai"|"manual"` unchanged for back-compat. **Backfill migration**: existing `manual`→
`"manual"`; existing `ai` with a `messageId`→`"emailExtraction"`. Also stamp the channel into the
`itemEvents.data` record at creation. (Field lives on `items`, already deleted via the
`householdItems` step — no new deletion path, but call it out in the migration.)

### 1.4 Behavioral contracts (UI-agnostic — issue #6)

- **Capped state:** parse and chat return `{ status:"capped", meter:{ period, cap, remainingUnits } }`
— a status code + payload, **not** a thrown error. (UI owns the words.)
- **Draft shape:** `DraftItem` = `items` editable fields with resolved absolute timing **plus
per-field flags**: `requiresReview`, `confidenceScore`, `ambiguousTimingText?` (the raw span that
could not be resolved). UI highlights flagged fields.
- **Ambiguity:** sourced from `resolveCandidateTiming` (`requiresReviewOverride` / unresolved
timing) — surfaced per draft, never silently dropped.
- **Edit-before-confirm:** confirmation carries an **edited payload**; the server **re-validates**
(`validateEditablePlanningRecordTiming`, membership) before persisting.
- **Failed tool/parse recovery:** typed error result; **no partial writes**; reservation released;
the assistant relays a graceful message and the turn stays usable.

### 1.5 Account-deletion additions (issue: launched-app data hygiene)

New **household-scoped** tables get cleanup steps inserted into `deleteHouseholdSteps`
(`lib/account_deletion.ts`), following the existing batch-delete plan pattern:
`householdAiUsage`, `aiUsageReservations`, `aiUsageEvents`, `quickCreateRuns` (PRD A);
`assistantThreads`, `assistantProposals` (PRD C). The **Agent component's own thread/message
tables** are cleared via the component's delete API inside the relevant cleanup steps (threads are
user-bound but act on a household — delete on both account- and household-deletion paths).
`assistantChannels` (future, user-scoped) → `deleteAccountSteps`. Each addition needs a
matching `convex-test` deletion assertion (see `account_deletion.vitest.ts`).

### 1.6 Feature flags & rollback

- Flags: `FEATURE_NL_QUICKCREATE` (A), `FEATURE_ASSISTANT` (C), `AI_METER_EMAIL_MIGRATED` (B).
- **A rollback:** flag off → entry point inert; tables/migration are additive (safe to leave).
- **B rollback:** flip `AI_METER_EMAIL_MIGRATED` off → email metering reverts to the
`email_usage.ts` delegators; backfill is additive and harmless.
- **C rollback:** flag off → assistant surface disabled; proposals/threads retained or cleaned by
cron.

---

## 2. PRD A — NL Quick-Create (parse-then-confirm)

### 2.1 Flow

```
client → action quickCreate.parse({ householdId, text, requestId })   [NO write]
  reserve(opKey=nlCreate:{runId})  → if over cap: {status:"capped"}
  buildInstructionPrompt(text, now, household.timezone, household.dateFormatPreference)
  provider (cheap model, JSON schema) → parse → dedupe(≤NL_MAX_DRAFTS) → resolve timing(anchor=now)
  record quickCreateRuns(status) ; complete(opKey)
  → { status:"ok", drafts: DraftItem[], needsClarification: string|null }
client shows drafts → user edits/confirms
  → mutation items.createFromAssistant(draft)  [WRITE, origin:"ai", createdVia:"nlQuickCreate"]
```

Parsing **writes nothing**; persistence is an ordinary mutation. This is what makes the parser
reusable as the assistant's create tool (PRD C).

### 2.2 New: prompt + schema (runtime-neutral, eval-able)

In `packages/email-extraction-core`, add a sibling of the email prompt:

- `INSTRUCTION_PROMPT_VERSION` constant (audit/versioning, like `EXTRACTION_PROMPT_VERSION`).
- `buildInstructionExtractionPrompt(text, ctx)` — semantics differ from email: the user is
**explicitly requesting** creation, so **drop** the email-only "discard newsletters / FYI /
non-actionable / reply-chain" rules. Faithfully convert to 1+ drafts; default
`actionability:"action"`; keep grounded timing **spans** so `resolveCandidateTiming` is reused
verbatim; keep `requiresReview`/`confidenceScore`.
- `getInstructionResponseSchema()` — same per-draft object shape as the email schema (reuse
normalizers/timing), top-level `{ drafts:[...], needsClarification: string|null }` (replaces
`noCandidateReason`; empty/contradictory input → a clarifying question, never a silent empty).

### 2.3 New: audit run table

`quickCreateRuns` (mirror `messageExtractionRuns`):
`{ householdId, actorUserId, provider, model, promptVersion, inputHash, status:"running"|"completed"|"failed",    draftCount, errorMessage?, startedAt, finishedAt? }`. Index `by_householdId`. `runId` is the
metering op-key suffix.

### 2.4 New: `convex/quickcreate.ts` → `parse`

- `action` (`"use node"`), args `{ householdId, text, requestId }`; `requireHouseholdMember`.
- Enforce `NL_MAX_INPUT_LENGTH`; reserve usage; on cap → `{status:"capped", meter}`.
- Build → call provider (via `ai_provider.ts`) → parse/dedupe/resolve (anchor `Date.now()`,
`household.timezone`, `household.dateFormatPreference`) → write `quickCreateRuns` → `complete`.
- Returns `{status:"ok", drafts, needsClarification}` | `{status:"capped",meter}` |
`{status:"error",code}` (reservation released on error).

### 2.5 `items.ts` refactor (enables A and C; behavior-preserving)

Extract behavior-preserving core helpers from each mutation:
`applyCreateItem / applyUpdateItem / applySetStatus / applyAssign / applyDismiss(ctx,{householdId, actorUserId,...})`. Existing public mutations (`items.create` etc.) become thin wrappers
(`requireHouseholdMember` + helper) — **public API contract unchanged** (covered by
`items.vitest.ts`). Add `items.createFromAssistant` (public mutation) → `applyCreateItem` with
`origin:"ai"`, `createdVia:"nlQuickCreate"`, and an `itemEvents` "Created from natural language".

> Note: `applyAssign` retains the existing notification side-effect (`items.ts:433-452`); that is
> exactly why PRD C never calls assign without confirmation (§4.3).

### 2.6 PRD A verification

- `pnpm test:convex`: `quickCreate.parse` with mocked provider (ok / capped / error / needs-clar);
meter reserve/complete/release **idempotency** (same op-key twice = one unit); `items.create`
contract unchanged after refactor; `createFromAssistant` sets `createdVia`; deletion test for the
new tables.
- Extend `evals/email` harness with utterance→expected-draft fixtures; run via
`node evals/email/runner/cli.mjs` (or a new `eval:nl` script).
- Manual: parse `"pay school fees Friday and book dentist next week"` → 2 resolved drafts in
household tz → confirm → 2 items (`createdVia:"nlQuickCreate"`).

---

## 3. PRD B — Unified meter migration (email → meter)

Migrate the **live** email path onto §1.1, gated by `AI_METER_EMAIL_MIGRATED`.

1. Backfill: seed `households.aiUsageCap` from `emailProcessingCap` (default `unlimited`); optionally
  seed current-period `householdAiUsage` from `householdEmailUsage`; create `aiUsageReservations`
   rows (`email:{messageId}`, status from `usageCountedAt`/`usageReservedAt`) for in-flight messages.
2. Switch call sites in `ingestion.ts` / `ingestion_actions.ts` to `ai_usage.*` with
  `kind:"emailExtraction"`, op-key `email:{messageId}`. Keep `email_usage.ts` exports as
   delegators (rollback path).
3. Gate flip on green `email_usage` + `ingestion` vitest suites; `imageProcessingCap` stays separate
  in v1 (fold later).

**Rollback:** flag off → revert to delegators (backfill is harmless/additive).
**Verification:** `pnpm test:convex` for email metering parity through the new path; in-flight
reservation backfill correctness; set `aiUsageCap` low and confirm email capping still works.

---

## 4. PRD C — In-app Assistant (Convex Agent component)

### 4.1 Foundation

- `npm i @convex-dev/agent` + AI-SDK OpenRouter provider; `app.use(agent)` in
`convex/convex.config.ts` (alongside `aggregate/migrations/resend`).
- One `Agent` in `convex/assistant.ts`: `ASSISTANT_MODEL`, system instructions, **items toolset**,
`**usageHandler`** (token telemetry → `aiUsageEvents`), and **per-turn caps** `maxSteps`,
`maxOutputTokens` (§1.1). Component owns thread/message persistence + streaming.
- **Threading:** one **private thread per user**, acting on the user's **active household**. Store
`{userId, householdId}` in `assistantThreads`.

### 4.2 Public surface (`convex/assistant.ts`)

- `createThread()` / `listThreads()` / `listMessages(threadId, paginationOpts)`.
- `sendMessage(threadId, text)` — `action`; verify thread ownership + `requireHouseholdMember`;
reserve `chatTurn` (op-key `chatTurn:{threadId}:{messageId}`); run turn (streaming optional);
`complete`/`release`; returns assistant message (+ any **pending proposals**).
- `confirmProposal(proposalId, editedPayload?)` / `rejectProposal(proposalId)` — see §4.3.

### 4.3 Confirmation model — durable, Solenne-owned (issues #1, #2)

**All assistant writes require confirmation in v1.** Reads execute freely; **every** mutating
intent (create, update, setStatus, assign, dismiss) produces a durable **proposal** the user must
confirm. Rationale: even "reversible" ops have side-effects — `assign` enqueues+flushes
notifications (`items.ts:433-452`). We relax to direct-execute for low-risk ops **only after eval
data**, behind a flag.

**Why a Solenne-owned table over the Agent's built-in tool-approval:** we need durable, queryable,
auditable, **channel-agnostic** state with an explicit diff, expiry, actor, and household — and it
must outlive a single in-app session and work for future WhatsApp/Telegram. The Agent's approval
mechanism is the transport; `**assistantProposals` is the source of truth.**

`assistantProposals`:
`{ threadId, messageId, toolCallId, householdId, actorUserId,    kind: "createItems"|"updateItem"|"setStatus"|"assign"|"dismiss",    payload (exact tool args), diff (before→after for updates), targetItemId?,    status: "pending"|"applied"|"rejected"|"expired"|"superseded",    expiresAt, createdAt, appliedAt?, resultItemIds? }`.
Indexes: `by_threadId`, `by_householdId_and_status`.

- Write tools **do not mutate** — they create a `pending` proposal and return its id + a
human-readable summary the assistant relays.
- `confirmProposal(proposalId, editedPayload?)`: re-check ownership/membership + `expiresAt`;
merge `editedPayload` (edit-before-confirm); **re-validate** (`validateEditablePlanningRecordTiming`);
apply via the `*ForActor` helper; mark `applied`. **Idempotent** (re-confirm → no-op).
- `rejectProposal` → `rejected`. A cron expires stale `pending` proposals.

### 4.4 Tool registry (extensible to all household ops — your scope answer)

Group tools by **domain** so future domains are drop-in:

```
toolRegistry = { items: [...],  /* future: household, sources, notifications */ }
```

v1 registers **items only**.


| Tool                                   | Type          | Maps to                                                                                                                                                               |
| -------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listItems(filter)`                    | read (direct) | `items.listByHousehold` / `listByHouseholdAndDateRange`; relative windows (`today`/`this_week`) resolved **server-side** in household tz — model never does date math |
| `getItem(itemId)`                      | read (direct) | `items.getById`                                                                                                                                                       |
| `listHouseholdMembers()`               | read (direct) | query `householdMembers` (+ `lib/householdMemberProfiles.ts`) so the model resolves "assign to Sarah" → `ownerUserId`                                                 |
| `createItemsFromText(text)`            | **proposal**  | reuses `quickCreate.parse` → drafts → `assistantProposals(kind:createItems)`                                                                                          |
| `updateItem(itemId, fields)`           | **proposal**  | `applyUpdateItem` on confirm                                                                                                                                          |
| `setItemStatus(itemId, status)`        | **proposal**  | `applySetStatus` on confirm                                                                                                                                           |
| `assignItem(itemId, ownerUserId|null)` | **proposal**  | `applyAssign` on confirm (notification side-effect)                                                                                                                   |
| `dismissItem(itemId)`                  | **proposal**  | `applyDismiss` on confirm (this is "delete")                                                                                                                          |


### 4.5 Authorization (Convex guideline)

Tools **never accept `userId`/`householdId` from the model**. `sendMessage` resolves identity from
Convex auth, binds it to the thread; every tool re-derives `householdId` from the thread and
re-checks ownership. Tools call internal `***ForActor`** functions that take a **verified**
`actorUserId`+`householdId` (the seam that lets future channels authorize a resolved actor without
Convex auth, §5). Prompt-injection containment: tools bounded to the actor's household, writes
gated by confirmation, v1 cannot touch membership/data export.

### 4.6 PRD C verification

- `pnpm test:convex`: proposal lifecycle (pending→applied / rejected / expired / re-confirm no-op /
edit-before-confirm re-validates); tool authorization rejects cross-household; `chatTurn` meter
idempotency + `maxSteps`/`maxOutputTokens` enforced; deletion tests for `assistantThreads`,
`assistantProposals`, Agent tables.
- Tool-calling eval: scripted turns ("what's due this week" → read; "move dentist to Fri & assign
Sarah" → 2 proposals; "delete fees" → dismiss proposal) asserting correct tool + args + that
**no write occurs pre-confirm**.
- Manual: thread → read query → propose update+assign → confirm one, reject one → verify items +
that assignment notification fires **only** on confirm.

---

## 5. Future (design-only, not built) — external channels

- `assistantChannels` `(provider, externalUserId) → userId` (+ verification); WhatsApp matches via
`users.phone`.
- Inbound webhook in `convex/http.ts` (mirror `resendInboundWebhook`/`resend_http.ts`) → resolve
channel → actor → household → drive `sendMessage` via the `***ForActor`** seam.
- Outbound provider action (Twilio/WhatsApp Cloud/Telegram), analogous to `resend_actions.ts`.
- Proposals already channel-agnostic (durable table), so confirmation works over chat too.

---

## 6. Critical files

**New:** `convex/quickcreate.ts`; `convex/assistant.ts`; `convex/ai_usage.ts`;
`convex/lib/ai_provider.ts`; package additions (`buildInstructionExtractionPrompt`,
`getInstructionResponseSchema`, `INSTRUCTION_PROMPT_VERSION`); migrations for new tables/columns.
New tables: `householdAiUsage`, `aiUsageReservations`, `aiUsageEvents`, `quickCreateRuns`,
`assistantThreads`, `assistantProposals` (+ Agent component tables).
**Modified:** `convex/items.ts` (extract `apply`* helpers + `*ForActor` + `createFromAssistant`;
add `createdVia`); `convex/convex.config.ts` (`app.use(agent)`); `convex/ingestion*.ts` (PRD B
metering swap); `convex/schema.ts` (new tables + `households.aiUsageCap` + `items.createdVia`);
`convex/lib/account_deletion.ts` (+ cleanup steps); `.env.example` (`ASSISTANT_MODEL`, limits, flags).

---

## 7. Open questions / risks

- **B is the regression risk** (live metering swap) — phased, flagged, test-gated.
- **Agent model cost/quality** — pick cheapest reliable tool-caller via §4.6 eval; `usageHandler`
  - per-turn caps contain spend (relevant to solo-dev economics).
- **Confirm-everything UX friction** — intentional for v1 safety; relax low-risk ops post-eval
behind a flag.
- **Token-weighted quota** — schema (`units:number`) leaves room; v1 stays action-weighted.

---

## 8. Deploy runbook (no-flag rollout)

This implementation ships **without feature flags** by deliberate choice, so PRD B's email-meter
swap goes live the moment the code deploys (there is no `AI_METER_EMAIL_MIGRATED` delegator path —
**B's rollback is a code revert**, not a flag flip). The live email and AI-request paths share the
idempotent reservation ledger, but enforce and display separate quota buckets in `householdAiUsage`,
so the backfills below must run to restore pre-deploy state and split existing aggregate rows.

**Window safety:** email extraction uses `emailProcessingCap`, and NL/chat AI requests use
`aiUsageCap`. Until bucket counters are backfilled, reads and cap checks fall back to the legacy
aggregate totals so existing capped households are not under-enforced. No downtime or ingestion
pause is required.

**Run immediately after deploy, in this order:**

```bash
npx convex run migrations:runBackfillHouseholdAiUsageCap            # 1. seed aiUsageCap from emailProcessingCap
npx convex run migrations:runBackfillHouseholdAiUsageFromEmailUsage  # 2. seed current-period used counts
npx convex run migrations:runBackfillEmailAiUsageReservations       # 3. ledger rows for in-flight messages
npx convex run migrations:runBackfillHouseholdAiUsageBuckets        # 4. split email vs NL/chat counters
npx convex run migrations:runBackfillItemCreatedVia                 # independent; run any time
```

Steps 2 and 3 touch different tables and are order-independent relative to each other; step 4 should
run after them so it can reconstruct email counts from message usage fields and AI-request counts
from non-email reservations. All five are idempotent and safe to re-run.

**Verify:** pick a household with prior `householdEmailUsage` for the current period and confirm
`getHouseholdEmailUsage` matches its previous `completedCount` / `reservedCount`; then send one
assistant/NL request and confirm the email usage query does not change.

---

## 9. UI / client surfaces

> **Scope:** this section is the client-side counterpart to §§2–4. The backend contracts above are
> UI-agnostic by design (§1.4); this section pins down *how* they are presented. **Web-first**
> (`@solenne/web`); mobile (`@solenne/mobile`) follows the same spec via the twin components mapped
> in §9.6. The current consumer — the dev harness at `apps/web/src/components/dev/`
> (`QuickCreatePanel`, `AssistantPanel`, route `_auth/_layout/dev-assistant.tsx`) — is a test rig,
> **not** the shipping UI; it stays as a backend smoke-test surface and is not linked from nav.

### 9.1 Design thesis — two surfaces, one shared draft/proposal kernel

There are exactly **two user-facing doors**, both opening into the same confirm-before-write room:

1. **Quick-Create** — fast, one-shot *capture* (muscle memory). Type a sentence → review draft(s) →
  confirm. No conversation.
2. **Assistant ("Ask")** — conversational *concierge* (thinking out loud). Reads answer inline;
  writes become durable proposals the user confirms.

The hard, already-shipped part — **review an AI-produced draft, see flagged fields, edit, then
commit** — is reused verbatim by *every* AI write path: email candidates (today), Quick-Create, and
assistant proposals. One **draft-editing kernel** backs all three:

- Web: the `PlanningItemDrawer` form (`components/planning/`, modes `create | item | candidate`,
`EMPTY_FORM` / `createFormState`, flag highlighting via the email-candidate path) **+** a
draft-card list row (reuse `CandidateQueue` row styling) **+** a proposal-card variant.

**v1 boundary:** the two surfaces stay parallel (capture via the create trigger; chat via the "Ask"
tab). We deliberately do **not** merge them or have "Ask" absorb the create action in v1 — let usage
data decide later. The shared kernel + shared draft vocabulary is what keeps "two surfaces" from
reading as two products.

### 9.2 Surface 1 — Quick-Create (PRD A client)

**Entry:** the existing create trigger opens `PlanningItemDrawer` in `create` mode, now with a
**"describe it" capture box at the top**; the manual form stays beneath an `— or —` divider as the
always-available fallback. Placeholder: `Describe it — "pay school fees Friday"`. Optional one-time
inline example on first open (the manual form below already demonstrates item shape, so no full
empty-state needed here).

**Flow:** box → `action quickcreate.parse({ householdId, text, requestId })` → branch on result:


| `parse` result                                    | UI                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{status:"ok"}`, **1 draft**                      | Fields drop straight into the drawer form (feels instant). Flagged fields (`requiresReview`, `ambiguousTimingText`, low `confidenceScore`) highlight exactly as the email-candidate path does. Confirm → `items.createFromAssistant` (`createdVia:"nlQuickCreate"`).                                                                                                                                        |
| `{status:"ok"}`, **2+ drafts**                    | Compact **stacked draft-card list** (CandidateQueue row styling — a list pattern users know), each card `edit`-expands the full form; single **"Add all"** action. Each confirm → `items.createFromAssistant`.                                                                                                                                            |
| `{status:"ok"}`, `needsClarification` (no drafts) | **Inline prompt under the box** (e.g. "When should this be due?"); preserve the typed text; **re-parse** in place. Never a silent empty; never auto-jumps to chat.                                                                                                                                                                                                                                          |
| `{status:"capped", meter}`                        | Gentle inline notice with `remainingUnits`; **manual form stays usable**; parse disabled.                                                                                                                                                                                                                                                                                                                   |
| `{status:"error", code}`                          | Inline retry affordance; manual form unaffected (parsing wrote nothing — §2.1).                                                                                                                                                                                                                                                                                                                             |


### 9.3 Surface 2 — Assistant / "Ask" (PRD C client)

**Entry:** a new nav destination. Web: add to `SHELL_NAV_ITEMS` (`shell/navigation.ts`, extend
`ShellNavId` + add a `/ask` route + `Sidebar`/`MobileTopBar` entry). Label **"Ask"** (verb-y, fits
the strip). Mobile: a native tab in `(tabs)/_layout.tsx`.

**Thread:** one per user+household (backend-enforced; `assistant.createThread` is idempotent).
Loads via `listThreads` / `listMessages` (paginated). Reads (`listItems`, `getItem`,
`listHouseholdMembers`) answer directly in the transcript.

**Writes → inline proposal cards** rendered under the assistant message, sourced from
`listPendingProposals(threadId)`. Each card: `Confirm / Edit / Reject`.

- **Confirm** → `confirmProposal(proposalId)`.
- **Edit** → opens the **same `PlanningItemDrawer`** prefilled and confirm-styled; edited payload
rides along as `confirmProposal(proposalId, editedPayload)` (server re-validates, §4.3).
- **Reject** → `rejectProposal(proposalId)`.

`createItemsFromText` in chat reuses `quickcreate.parse`, so "add dentist Friday" in the thread
yields the **same draft-card** as the capture flow — wrapped as a `createItems` proposal. Identical
vocabulary across both surfaces.

**Streaming:** stream assistant tokens for responsiveness (Agent component supports it); cleanly
deferrable — a non-streaming turn can ship first.

**Send result handling:** mirror §9.2 for `{status:"capped"}` / `{status:"error"}` (inline, turn
stays usable; reservation already released server-side).

### 9.4 "Ask" empty state (first-run / post-clear teaching surface)

Shown only on a fresh thread (returning users land in their transcript). It is the feature's first
impression and must teach: it answers questions, it can make changes, and **it never writes without
asking.**

```
✺  Ask Solenne
   Your household, in plain language.

   TRY ASKING            (read chips)
   [ What's due this week? ]  [ What's assigned to me? ]

   TRY DOING             (write chips)
   [ Add: pay school fees Friday ]
   [ Move dentist to Friday ]

   🔒 I'll always show you a change before it's saved.
```

- **Chips fire as prompts on tap.** The **Asking / Doing split teaches the two-mode model** in the
labels themselves.
- The **🔒 line is load-bearing**, not boilerplate — it states the v1 safety thesis up front so the
first proposal card reads as *expected*, not alarming.
- **Phased chips:** v1 ships **static** representative chips (always work, no data dependency);
phase 2 may derive **one** chip from a real upcoming item title (a `listItems` call on tab open)
for "it knows my stuff" feel.

### 9.5 Shared components (build once, used by all AI write paths)


| Component                                    | Backs                                                    | Reused by                                                                     |
| -------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Draft/item form (`PlanningItemDrawer` body)  | edit + flag-highlight + validate | manual create, email candidate, Quick-Create (1 draft), proposal `Edit`       |
| Draft-card list row (CandidateQueue styling) | compact reviewable draft         | email candidate queue, Quick-Create (2+ drafts), chat `createItems` proposals |
| Proposal card                                | `kind` summary + diff + Confirm/Edit/Reject | "Ask" transcript                                                              |


### 9.6 Mobile parity (follows web)

1:1 mapping for the later mobile pass: `PlanningItemDrawer` → the `/task` route (`TaskScreen` /
`TaskEditor`, `apps/mobile/src/screens/`, modes `create|item|candidate|draftEdit`); capture box at
top of create mode; `SHELL_NAV_ITEMS` sidebar item → native tab in `(tabs)/_layout.tsx`; proposal
`Edit` → opens the `/task` route prefilled. The `CreateTaskFab` create entry is unchanged besides
gaining the capture box.

### 9.7 UI verification

- Web component tests (`pnpm test:web`): Quick-Create 1-draft → form prefill; 2+ → list + "Add all";
`needsClarification` → inline prompt + re-parse keeps text; capped/error keep manual form usable.
- "Ask": empty state renders chips on fresh thread and not on a thread with history; chip tap sends
the prompt; proposal card Confirm/Edit/Reject calls the right mutation; `Edit` opens the drawer
with the proposal payload and threads `editedPayload` into `confirmProposal`.
- Manual: FAB → "pay school fees Friday and book dentist next week" → 2-draft list → Add all → 2
items (`createdVia:"nlQuickCreate"`); "Ask" → "what's due this week" (read) → "move dentist to Fri
& assign Sarah" → 2 proposals → confirm one, reject one → assignment notification fires only on
confirm.

### 9.8 QC findings and proposed solutions

These are follow-up findings from NLQ interface QC. They are intentionally collected here instead
of woven into the primary client spec above so the original product contract stays readable while
the repair scope remains explicit.

1. **Manual create is not picking up assignee.**

   Reasoning: assignee is ownership intent, not visual metadata. Dropping `ownerUserId` means the
   user sees an assigned item in the form but gets an unassigned item after save, which breaks "Mine"
   views, assignee filters, and assignment notification expectations.

   Proposed solution: audit the shared create payload path from `PlanningItemDrawer` /
   `PlanningItemFormFields` through manual `items.create` and parsed-draft
   `items.createFromAssistant`. Ensure the selected `ownerUserId` is included in both mutation
   payloads, and add a web component regression test for manual create with a selected household
   member.

2. **Manual multi-task create has no way back after reviewing one draft.**

   Reasoning: for 2+ parsed drafts, the stacked list is the review home. Collapsing into a single
   full-form editor strands the user on one draft, so they cannot inspect the rest before deciding
   whether to add all.

   Proposed solution: preserve the parsed draft list as durable local review state. `Edit` should
   open a per-draft editor with a `Back to drafts` / `Review other drafts` affordance, save that
   draft's edits back into the list, and let `Add all` create the remaining drafts with edits
   applied.

3. **Chat needs a better loading state or streaming.**

   Reasoning: multi-step agent turns can involve reads, proposal creation, and model output. If the
   transcript stays static after send, the user cannot tell whether Solenne is working or hung.

   Implemented solution: Ask uses Convex Agent streaming deltas for assistant text and keeps the
   in-transcript assistant-working row as a fallback until streamed text, a proposal card, a cap
   notice, or an error appears. A disabled composer alone is not sufficient.

4. **Chat should acknowledge confirmation instead of ending silently.**

   Reasoning: after confirmation, the proposal is a committed write. Removing the pending card
   without a conversational acknowledgement makes the action feel ambiguous and can read as a
   stalled conversation.

   Proposed solution: after `confirmProposal` returns `applied`, render a visible applied state and
   add an assistant-style acknowledgement in the transcript or card area, such as "Done — I added 2
   tasks." Keep this separate from the original pending proposal so the outcome remains auditable.

5. **Chat edit only allows editing the first item.**

   Reasoning: `createItems` proposals can contain multiple drafts. Editing only `drafts[0]` makes
   the proposal review incomplete and undermines the shared "review every AI-produced draft" model.

   Proposed solution: reuse the multi-draft review kernel for `createItems` proposals. The edit
   surface should show all proposed drafts, allow editing any draft, preserve unchanged drafts, and
   send an `editedPayload` containing the complete draft array back to `confirmProposal`.
