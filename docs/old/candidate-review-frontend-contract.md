# Candidate Review Frontend Contract

## Purpose

This document defines the frontend contract for rendering and acting on extracted email candidates before they are promoted into final `items`.

It is written against the current backend extraction pipeline in:

- `convex/ingestion.ts`
- `convex/ingestion_actions.ts`
- `convex/schema.ts`

The goal is to let another agent implement a review UI without needing to invent the product behavior, UI states, or data contract.

## Frontend Scope

The initial frontend target is the signed-in web app in `apps/web`.

Recommended first surface:

- a new `Needs review` section on the dashboard above the existing Upcoming items list

This keeps the first implementation close to the current inbox experience and avoids introducing a separate route before the review flow is validated.

Frontend responsibilities:

- render pending extraction candidates for the current household
- show source traceability back to the email
- let the user approve or dismiss each candidate
- visually distinguish ambiguous candidates from higher-confidence candidates
- update the list immediately after an action succeeds

Backend responsibilities:

- provide a stable read model for pending candidates
- promote approved candidates into `items`
- dismiss rejected candidates without deleting traceability

## Current Backend Surface

Already implemented and callable from the frontend:

```ts
api.ingestion.listCandidatesByHousehold({
  householdId,
  limit?,
})
```

Current query behavior:

- returns only `pendingReview` candidates
- includes candidate fields plus minimal source message metadata
- requires household membership

Current result shape is effectively:

```ts
type CandidateReviewItem = {
  _id: Id<"extractionCandidates">;
  householdId: Id<"households">;
  sourceId: Id<"sources">;
  messageId: Id<"messages">;
  runId: Id<"messageExtractionRuns">;
  status: "pendingReview";
  itemType: "task" | "event" | "deadline" | "payment" | "form" | "pickup" | "bring" | "other";
  title: string;
  summary?: string;
  location?: string;
  dueAt?: number;
  startAt?: number;
  endAt?: number;
  allDay?: boolean;
  confidenceScore?: number;
  requiresReview: boolean;
  evidenceText?: string;
  sourceFingerprint: string;
  createdAt: number;
  updatedAt: number;
  message: {
    subject?: string;
    fromName?: string;
    fromAddress?: string;
    receivedAt: number;
    snippet?: string;
  } | null;
};
```

## Required Write Contract

The backend does not yet expose write actions for review. The frontend implementation should assume these are required and use the following contract.

### 1. Approve Candidate

Recommended public mutation:

```ts
api.ingestion.approveCandidate({
  candidateId,
})
```

Arguments:

- `candidateId: Id<"extractionCandidates">`

Behavior:

- authorize household access from the candidate
- create a new `items` row using the candidate fields
- set:
  - `origin: "ai"`
  - `status: "new"`
  - `changeState: "none"`
  - `needsReview: false`
  - `messageId`, `sourceId`, `householdId` from the candidate
- set candidate `status = "promoted"`
- create an `itemEvents` row with:
  - `eventType: "extracted"`
  - `messageId`
  - `summary: "Approved from email extraction candidate"`

Return shape:

```ts
{
  itemId: Id<"items">;
  candidateId: Id<"extractionCandidates">;
}
```

### 2. Dismiss Candidate

Recommended public mutation:

```ts
api.ingestion.dismissCandidate({
  candidateId,
})
```

Arguments:

- `candidateId: Id<"extractionCandidates">`

Behavior:

- authorize household access from the candidate
- set candidate `status = "dismissed"`
- do not delete the candidate
- do not create an `items` row

Return shape:

```ts
{
  candidateId: Id<"extractionCandidates">;
}
```

## UI Contract

### Section Placement

Render the review queue above [ItemsList.tsx](/Users/glennlee/Documents/solenne/apps/web/src/components/routes/dashboard/ItemsList.tsx) on the dashboard.

Section rules:

- hide the section entirely when there are zero pending candidates
- show the section title as `Needs review`
- show a small count pill matching the existing dashboard style

### Component Structure

Recommended component split:

- `CandidateReviewSection.tsx`
- `CandidateReviewCard.tsx`
- `CandidateReviewMeta.tsx`
- `CandidateReviewActions.tsx`

The parent section should read like:

```tsx
<CandidateReviewSection>
  <CandidateReviewCard />
</CandidateReviewSection>
```

No deeply nested card markup should live inline in the route file.

### Card Layout

Each candidate renders as one card with:

1. type badge
2. title
3. summary, if present
4. date/time row
5. location row, if present
6. evidence row
7. source email row
8. review state cue
9. action buttons

### Visual Language

Reuse the existing item type mapping from [ItemsList.tsx](/Users/glennlee/Documents/solenne/apps/web/src/components/routes/dashboard/ItemsList.tsx):

- `task`
- `event`
- `deadline`
- `payment`
- `form`
- `pickup`
- `bring`
- `other`

Additional review styling rules:

- if `requiresReview === true`, add a subtle amber review badge such as `REVIEW`
- if `confidenceScore` exists and is below `0.65`, show a secondary text cue: `Low confidence`
- do not render raw numeric confidence scores in v1

### Date/Time Rendering

Render dates using the user’s local timezone.

Rules:

- if `startAt` and `endAt` exist: show a range
- if `startAt` exists only: show the start time
- if `dueAt` exists only: show `Due ...`
- if `allDay === true`: show date only, no time
- if no temporal field exists: omit the time row

### Source Traceability

Show a compact source box at the bottom of each card with:

- email subject
- sender display: prefer `fromName`, otherwise `fromAddress`
- received date
- snippet, truncated to 2 lines

If `message === null`, render:

- `Source email unavailable`

### Action Buttons

Each card has exactly two primary actions:

- `Approve`
- `Dismiss`

Behavior:

- disable both while the mutation is in flight
- on approve success:
  - optimistically remove the card from the queue, or refetch immediately
- on dismiss success:
  - remove the card from the queue
- on failure:
  - keep the card visible
  - show a compact inline error or toast

No inline editing is part of this first contract.

## Empty, Loading, And Error States

### Loading

- while the query is `undefined`, render nothing or a small skeleton block
- do not flash an empty state before the query resolves

### Empty

- hide the section when the query returns an empty array

### Error

- if the query fails, render a small retryable error card:
  - title: `Couldn’t load review items`
  - detail: `Try again in a moment.`

## Interaction Rules

- The queue order should be newest first.
- One candidate maps to one review card.
- Approve and dismiss are terminal for the card in the current queue view.
- The UI should not attempt to merge or deduplicate candidates client-side.
- The UI should not show promoted or dismissed candidates in the v1 queue.

## Acceptance Criteria

- A household with pending candidates sees a `Needs review` section on dashboard load.
- Each pending candidate shows type, title, evidence, and source email context.
- A candidate marked `requiresReview` is visually distinguishable from higher-confidence cards.
- Approving a candidate removes it from the review queue and creates a new `item`.
- Dismissing a candidate removes it from the review queue and does not create an `item`.
- The implementation does not invent client-side business logic beyond the backend contract above.
