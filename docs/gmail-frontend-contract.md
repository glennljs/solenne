# Gmail Frontend Contract

## Purpose

This document defines the frontend contract for letting an authenticated Solenne user connect a Gmail account from the web app, land back in-product after OAuth, and manage the connection after setup.

It is written against the Gmail backend that already exists in `convex/gmail_actions.ts`, `convex/gmail.ts`, `convex/gmail_state.ts`, and `convex/http.ts`.

## Current Backend Surface

Already implemented and callable from the frontend:

- `api.gmail_actions.beginConnect`
- `api.gmail_actions.pauseSource`
- `api.gmail_actions.resumeSource`
- `api.gmail_actions.disconnectSource`

Already implemented as HTTP routes:

- `GET /oauth/google/gmail/callback`
- `POST /webhooks/gmail/pubsub`

Important backend behavior:

- `beginConnect` requires a `householdId` and returns `{ authUrl }`.
- The OAuth callback exchanges the Google code, creates or updates the Gmail source, stores encrypted refresh-token state, starts Gmail watch registration, and schedules the initial sync.
- On success, the callback redirects to `redirectTo` if one was provided when connect started; otherwise it redirects to `${SITE_URL}/dashboard?gmail=connected`.
- On failure, the callback redirects to `${SITE_URL}/dashboard?gmail=error&reason=...`.
- Disconnect removes Gmail account state and marks the source as `paused`.
- Pause stops Gmail watch best-effort and marks the source as `paused`.
- Resume re-registers Gmail watch, marks the source as `active`, and schedules a history sync.

## Frontend Scope

The initial frontend target is the signed-in web app settings surface, replacing the placeholder Gmail row in [ConnectedAccountsSection.tsx](/Users/glennlee/Documents/solenne/apps/web/src/components/routes/settings/ConnectedAccountsSection.tsx).

Frontend responsibilities:

- Render the current Gmail connection state for the current household.
- Start OAuth when the user clicks Connect.
- Handle the post-OAuth redirect state on return to the app.
- Let the user pause, resume, reconnect, or disconnect after setup.
- Show friendly loading, success, and error states without exposing raw backend internals.

Backend responsibilities:

- Authorize household access.
- Generate the Google auth URL.
- Complete OAuth and persist connection state.
- Keep Gmail watch/sync lifecycle running after connection.

## Required Read Contract

The backend does not currently expose a public Gmail read model for the frontend. The frontend should not read directly from internal queries or infer state from URL params alone.

Add one public query for the current household Gmail connection. Recommended shape:

```ts
type GmailConnectionStatus =
	| "disconnected"
	| "active"
	| "paused"
	| "error"
	| "reauthRequired";

type GmailConnectionView =
	| {
			status: "disconnected";
	  }
	| {
			status: "active" | "paused" | "error" | "reauthRequired";
			sourceId: Id<"sources">;
			email: string;
			ingestionMode: "inbox" | "label" | "mailbox";
			ingestionLabelId?: string;
			lastSyncedAt?: number;
			initialBackfillCompletedAt?: number;
			watchExpirationAt?: number;
			lastError?: string;
			lastErrorAt?: number;
	  };
```

Recommended public function:

```ts
api.gmail.getCurrentHouseholdConnection(): GmailConnectionView
```

Contract rules:

- It must derive the household server-side from the authenticated user, or accept `householdId` only if the rest of the app continues using explicit household-scoped queries.
- It must return `status: "disconnected"` when no Gmail source exists for the current household.
- It must expose only UI-safe data. Never expose refresh tokens, OAuth state, or Gmail history cursors.
- `email` should come from the connected Gmail account and is what the UI shows to the user.

## Write Contract

### 1. Start Connect

Frontend calls:

```ts
api.gmail_actions.beginConnect({
	householdId,
	redirectTo,
});
```

Arguments:

- `householdId: Id<"households">`
- `redirectTo?: string`

Response:

```ts
{ authUrl: string }
```

Frontend behavior:

- Call this only after the current household is loaded.
- Set `redirectTo` to the final in-app URL the user should land on after OAuth. Recommended value: the absolute settings URL for the web app, for example `https://app.solenne.ai/settings?gmail=connected`.
- Redirect with `window.location.assign(authUrl)`.
- Disable the Connect button while the action is in flight.

Inference:

- The backend treats `redirectTo` as an opaque string and later redirects to it directly. Using an absolute web-app URL is the safest contract.

### 2. Pause

Frontend calls:

```ts
api.gmail_actions.pauseSource({ sourceId })
```

Behavior:

- Valid only for an existing Gmail source.
- After success, refetch the Gmail connection query and show the row as paused.

### 3. Resume

Frontend calls:

```ts
api.gmail_actions.resumeSource({ sourceId })
```

Behavior:

- After success, refetch the Gmail connection query.
- UI should communicate that sync may take a moment because resume schedules a history sync after watch registration.

### 4. Disconnect

Frontend calls:

```ts
api.gmail_actions.disconnectSource({ sourceId })
```

Behavior:

- Require an explicit confirm step in the UI.
- After success, refetch the Gmail connection query and show the disconnected state.
- Existing imported messages are not deleted by the current backend implementation.

Account deletion behaves differently from disconnect:

- If the deleting user is the only active owner of a household, Solenne deletes that household and its connected ingestion/source history.
- If another active owner remains, Solenne removes the deleting user from the household and keeps household-level connections in place for the remaining members.

## Redirect Contract

The frontend must handle two callback outcomes via URL search params:

- `gmail=connected`
- `gmail=error`

The backend may also append:

- `reason=<backend-or-provider-error>`

Frontend rules:

- Treat `gmail=connected` as "OAuth succeeded and initial sync was scheduled", not "all mail is fully imported".
- Treat `gmail=error` as a recoverable connect failure.
- Map `reason` to user-friendly copy. Do not render raw backend error text directly as the main UI string.
- After showing a toast/banner, clear the search params from the URL so refresh does not replay the message.

Recommended copy mapping:

- `access_denied` -> "Gmail connection was canceled."
- `missing_code_or_state` -> "Gmail connection could not be completed. Please try again."
- `Invalid or expired Gmail OAuth state` -> "Your Gmail connection link expired. Please try again."
- `Google did not return a refresh token` -> "Google did not return permission to keep Gmail connected. Try again and accept the requested access."
- `This Gmail account is already connected to another household` -> "That Gmail account is already connected to another Solenne household."
- fallback -> "We couldn't connect Gmail. Please try again."

## UI State Contract

### Disconnected

Show:

- Provider: `Gmail`
- Detail: `Not connected`
- Primary action: `Connect Gmail`

### Connecting

Show:

- Disabled button state after `beginConnect`
- Optional inline copy: `Redirecting to Google…`

### Connected And Healthy

Condition:

- Query returns `status: "active"`

Show:

- Connected email address
- Secondary status text:
  - `Syncing inbox` if `initialBackfillCompletedAt` is absent
  - `Connected` if `initialBackfillCompletedAt` is present
- Actions: `Pause`, `Disconnect`

### Paused

Condition:

- Query returns `status: "paused"`

Show:

- Connected email address
- Status badge: `Paused`
- Actions: `Resume`, `Disconnect`

### Needs Attention

Condition:

- Query returns `status: "error"` or `status: "reauthRequired"`

Show:

- Connected email address
- Status badge: `Needs attention`
- Friendly error text derived from `lastError`
- Actions:
  - `Reconnect Gmail` for `reauthRequired`
  - `Try again` or `Resume` for generic `error`, depending on final product choice
  - `Disconnect`

Recommended reconnect behavior:

- Reuse `beginConnect` and let OAuth upsert the existing Gmail source.

## Suggested Frontend API Usage

Recommended data flow in the settings route:

```ts
const household = useQuery(api.households.getCurrentHousehold);
const gmail = useQuery(
	api.gmail.getCurrentHouseholdConnection,
	household ? { householdId: household._id } : "skip",
);

const beginConnect = useAction(api.gmail_actions.beginConnect);
const pauseSource = useAction(api.gmail_actions.pauseSource);
const resumeSource = useAction(api.gmail_actions.resumeSource);
const disconnectSource = useAction(api.gmail_actions.disconnectSource);
```

Recommended interaction flow:

1. Load the current household.
2. Load the Gmail connection view for that household.
3. If disconnected, clicking Connect calls `beginConnect` then redirects to `authUrl`.
4. Google returns to `/oauth/google/gmail/callback`.
5. Backend redirects back into the app.
6. Frontend reads the `gmail` search param, shows feedback, clears the param, and refetches the Gmail connection view.

## Suggested Component Boundary

Keep the UI split into:

- `ConnectedAccountsSection`: section shell and list layout
- `GmailConnectionRow`: Gmail-specific rendering and actions
- `useGmailConnectionBanner`: reads `gmail` / `reason` from the URL and turns them into user-facing copy

This keeps the settings page readable and avoids mixing URL handling, mutations, and row rendering in one component.

## Non-Goals For V1

These are not required for the first frontend tie-in:

- Choosing Gmail labels during connect
- Supporting multiple Gmail accounts per household
- Showing live sync-run history
- Managing Pub/Sub or watch health directly in the UI
- Deleting previously imported messages on disconnect

## Acceptance Criteria

The frontend contract is satisfied when:

- A signed-in user with a household can click `Connect Gmail`.
- The app redirects to Google and returns to the web app afterward.
- The web app shows a success or failure message based on callback URL params.
- The connected Gmail row reflects the persisted backend state after refetch.
- The user can pause, resume, and disconnect from the settings screen.
- No secret connector state is exposed to the browser.
