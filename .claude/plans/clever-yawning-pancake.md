# P0 Foundations — apps/web Bootstrap

## Context

`apps/web` is the signed-in Solenne product (separate from the public `apps/marketing` site). It currently has only a bare `package.json` with no deps, no code, and no tooling. This plan brings it from zero to a working app shell: Vite + React 19, TanStack Router v1, Convex Auth (`@convex-dev/auth`), PostHog analytics/flags, access-control data model, and operational basics (logger, analytics wrapper, error boundary).

Tech decisions: `@convex-dev/auth` (self-hosted JWTs, no external OAuth needed for P0), TanStack Router v1 (file-based), PostHog (analytics + feature flags + error capture).

---

## Prerequisites (one-time, before writing code)

1. **Run the `@convex-dev/auth` generator** — generates `JWT_PRIVATE_KEY` + `JWKS`:
   ```
   npx @convex-dev/auth
   ```
2. **Set these in the Convex dashboard** (Settings → Environment Variables):
   - `JWT_PRIVATE_KEY` — from generator output
   - `JWKS` — from generator output
   - `CONVEX_SITE_URL` — your deployment's site URL, e.g. `https://efficient-sturgeon-799.convex.site`
   > ⚠️ `CONVEX_SITE_URL` is a Convex-side env var, NOT a `VITE_` var. Set in dashboard only.

3. **Create a PostHog project** at `app.posthog.com` → copy project API key + ingestion host.

4. **Add to `.env.local`** (repo root):
   ```
   VITE_POSTHOG_KEY=phc_yourkeyhere
   VITE_POSTHOG_HOST=https://us.i.posthog.com
   ```

5. **Update `.env.example`** (add two lines):
   ```
   VITE_POSTHOG_KEY=phc_your_posthog_key
   VITE_POSTHOG_HOST=https://us.i.posthog.com
   ```

---

## Backend Changes (`convex/`)

### `convex/schema.ts` — extend (keep `waitlist` table)

```typescript
import { authTables } from "@convex-dev/auth/server";
// spread authTables first, then waitlist, then new tables
export default defineSchema({
  ...authTables,
  waitlist: ...,       // unchanged
  households: defineTable({
    name: v.string(),
    createdBy: v.id("users"),
    createdAt: v.number(),
  }).index("by_created_by", ["createdBy"]),

  household_members: defineTable({
    householdId: v.id("households"),
    userId: v.id("users"),
    role: v.union(v.literal("owner"), v.literal("member")),
    joinedAt: v.number(),
  })
    .index("by_household", ["householdId"])
    .index("by_user", ["userId"])
    .index("by_household_and_user", ["householdId", "userId"]),

  invite_tokens: defineTable({
    householdId: v.id("households"),
    token: v.string(),
    role: v.union(v.literal("owner"), v.literal("member")),
    createdBy: v.id("users"),
    expiresAt: v.number(),
    usedAt: v.optional(v.number()),
  }).index("by_token", ["token"]),
});
```
> ⚠️ Missing `...authTables` spread = cryptic type error. `authTables` defines the `users` table — do NOT define it manually.

---

### `convex/auth.ts` — NEW

```typescript
import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Password],
});
```

---

### `convex/auth.config.ts` — NEW

```typescript
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL,
      applicationID: "convex",
    },
  ],
};
```
> Without this file, `ctx.auth.getUserIdentity()` always returns `null`.

---

### `convex/http.ts` — NEW

```typescript
import { httpRouter } from "convex/server";
import { auth } from "./auth";

const http = httpRouter();
auth.addHttpRoutes(http);  // registers /api/auth/* routes for session management

export default http;
```

---

### `convex/lib/helpers.ts` — NEW (plain TS helpers, NOT registered Convex functions)

Three exported helper functions, imported by other Convex files:

**`requireUser(ctx: QueryCtx | MutationCtx)`**
- `ctx.auth.getUserIdentity()` → if null, throw `new ConvexError("Not authenticated")`
- Look up user: `ctx.db.query("users").withIndex("by_token_identifier", q => q.eq("tokenIdentifier", identity.tokenIdentifier)).unique()`
- Return `{ identity, userId: user._id }`
- Use `identity.tokenIdentifier` (not `identity.subject`) per Convex guidelines

**`requireHouseholdMember(ctx, householdId: Id<"households">)`**
- Call `requireUser(ctx)` → get `userId`
- Query `household_members` using compound index `by_household_and_user`
- If null → throw `new ConvexError("Not a member of this household")`
- Return membership doc

**`requireHouseholdOwner(ctx, householdId: Id<"households">)`**
- Call `requireHouseholdMember(ctx, householdId)`
- If `membership.role !== "owner"` → throw `new ConvexError("Owner access required")`
- Return membership doc

Import: `ConvexError` from `"convex/values"`, `QueryCtx`/`MutationCtx` from `./_generated/server`, `Id`/`Doc` from `./_generated/dataModel`.

---

### `convex/users.ts` — NEW

```typescript
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return ctx.db
      .query("users")
      .withIndex("by_token_identifier", q =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
  },
});
```
Returns `null` if unauthenticated or user record not yet written (transient post-signup state).

---

### `convex/households.ts` — NEW

**`createHousehold`** (mutation): args `{ name: v.string() }`
- `requireUser(ctx)` → `userId`
- Insert household + insert household_members row (role: "owner") **in same transaction**
- Return `householdId`

**`getCurrentHousehold`** (query): args `{}`
- `requireUser(ctx)` but return `null` (not throw) if unauthenticated — dashboard uses this to decide redirect
- Query `household_members` by `by_user` index for `userId`, `.take(1)`
- If empty → return `null`
- `ctx.db.get("households", membership.householdId)` → return household doc

**`getHousehold`** (query): args `{ householdId: v.id("households") }`
- `requireHouseholdMember(ctx, args.householdId)` (throws if not member)
- Return `ctx.db.get("households", args.householdId)`

---

### `convex/household_members.ts` — NEW

**`getMembers`** (query): args `{ householdId: v.id("households") }`
- `requireHouseholdMember(ctx, args.householdId)`
- `.withIndex("by_household", ...).take(100)` — bounded, NOT `.collect()`

**`removeMember`** (mutation): args `{ householdId: v.id("households"), targetUserId: v.id("users") }`
- `requireHouseholdOwner(ctx, args.householdId)`
- Prevent owner removing themselves
- Look up target membership via `by_household_and_user` compound index → `ctx.db.delete`

**`addMember`** (internalMutation): args `{ householdId, userId, role }`
- Check if membership already exists (idempotent)
- `ctx.db.insert("household_members", { ... })`
- Only callable from other Convex functions (via `internal.household_members.addMember`)

---

### `convex/invites.ts` — NEW

**`createInviteToken`** (mutation): args `{ householdId: v.id("households"), role, expiresInHours?: v.optional(v.number()) }`
- `requireHouseholdOwner(ctx, args.householdId)`
- `token = crypto.randomUUID()` — available in V8 runtime, no `"use node"` needed
- `expiresAt = Date.now() + (expiresInHours ?? 48) * 3_600_000`
- Insert and return `token` string

**`getInviteInfo`** (public query): args `{ token: v.string() }`
- Look up by `by_token` index — if not found, expired, or `usedAt` set → return `null`
- Return `{ householdId, role }` only — don't leak full record

**`acceptInvite`** (mutation): args `{ token: v.string() }`
- `requireUser(ctx)`
- Look up token → validate (throw `ConvexError("Invalid or expired invite")` if bad)
- `ctx.runMutation(internal.household_members.addMember, { householdId, userId, role })`
- `ctx.db.patch(tokenDoc._id, { usedAt: Date.now() })`
- Return `householdId`
- Token check + `usedAt` patch happen in same mutation = no race condition

---

## apps/web Scaffold

### `apps/web/package.json`

Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `typecheck`

Dependencies:
- `react: ^19.2.4`, `react-dom: ^19.2.4`
- `convex: ^1.34.0`
- `@convex-dev/auth` (same version installed by generator)
- `@tanstack/react-router`
- `posthog-js`

DevDependencies:
- `vite: ^8.0.1`, `@vitejs/plugin-react: ^6.0.1`
- `tailwindcss: ^4.2.2`, `@tailwindcss/vite: ^4.2.2`
- `typescript: ^6.0.2`, `@types/react: ^19.2.14`, `@types/react-dom: ^19.2.3`
- `@tanstack/router-plugin` (Vite plugin for file-based routing)
- `@tanstack/router-devtools`

---

### `apps/web/vite.config.ts`

```typescript
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  envDir: resolve(__dirname, "../.."),  // reads .env from monorepo root
  plugins: [
    TanStackRouterVite({               // MUST be before react()
      routesDirectory: "./src/routes",
      generatedRouteTree: "./src/routeTree.gen.ts",
    }),
    react(),
    tailwindcss(),
  ],
});
```

---

### `apps/web/tsconfig.json`

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "types": ["vite/client"] },
  "include": ["src"]
}
```

---

### `apps/web/index.html`

Standard HTML shell, `<div id="root">`, `<script type="module" src="/src/main.tsx">`.

---

### `apps/web/src/vite-env.d.ts`

```typescript
/// <reference types="vite/client" />
```

---

### `apps/web/src/styles.css`

```css
@import "tailwindcss";
```

---

### `apps/web/src/router.ts`

```typescript
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import type { ConvexReactClient } from "convex/react";

export type RouterContext = { convex: ConvexReactClient };

export const router = createRouter({
  routeTree,
  context: { convex: undefined! },
});

declare module "@tanstack/react-router" {
  interface Register { router: typeof router; }
}
```

---

### `apps/web/src/main.tsx`

1. Read `VITE_CONVEX_URL` — if missing, render error state (mirror marketing pattern)
2. `initPostHog(VITE_POSTHOG_KEY, VITE_POSTHOG_HOST)` — before React render
3. `const convex = new ConvexReactClient(VITE_CONVEX_URL)`
4. `router.update({ context: { convex } })`
5. `createRoot(...).render(<StrictMode><RouterProvider router={router} /></StrictMode>)`

---

### Route file tree (`apps/web/src/routes/`)

```
__root.tsx              # Root layout — all providers
index.tsx               # "/" — redirects based on auth state
sign-in.tsx             # "/sign-in"
sign-up.tsx             # "/sign-up"
_auth.tsx               # Pathless layout route — auth guard
_auth/
  index.tsx             # "/dashboard"
  onboarding.tsx        # "/onboarding"
```

---

### `src/routes/__root.tsx`

Use `createRootRouteWithContext<RouterContext>()`. Component wraps with:
- `<ConvexAuthProvider client={convex}>` from `@convex-dev/auth/react`
- `<PostHogProvider client={posthog}>` from `posthog-js/react`
- `<ErrorBoundary>`
- `<Suspense fallback={<LoadingScreen />}>`
- `<Outlet />`

> ⚠️ Use `ConvexAuthProvider` (NOT `ConvexProvider`). Using the wrong provider silently breaks auth — tokens never get sent with requests.

---

### `src/routes/index.tsx` — Route `/`

```typescript
function IndexRoute() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <LoadingScreen />;
  throw redirect({ to: isAuthenticated ? "/dashboard" : "/sign-in" });
}
```

---

### `src/routes/sign-in.tsx` — Route `/sign-in`

Use `useAuthActions()` from `@convex-dev/auth/react`:
```typescript
await signIn("password", { email, password, flow: "signIn" });
trackEvent("user_signed_in");
navigate({ to: "/dashboard" });
```
Catch errors, show inline error message.

---

### `src/routes/sign-up.tsx` — Route `/sign-up`

Same shape as sign-in but `flow: "signUp"` and navigate to `/onboarding` on success:
```typescript
await signIn("password", { email, password, flow: "signUp" });
trackEvent("user_signed_up");
navigate({ to: "/onboarding" });
```

---

### `src/routes/_auth.tsx` — Pathless auth guard

Underscore prefix = no URL segment added. All children inherit the auth check.

```typescript
function AuthLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <LoadingScreen />;
  if (!isAuthenticated) throw redirect({ to: "/sign-in" });
  return <Outlet />;
}
```

---

### `src/routes/_auth/index.tsx` — Route `/dashboard`

```typescript
function DashboardPage() {
  const household = useQuery(api.households.getCurrentHousehold);
  if (household === undefined) return <LoadingScreen />;   // loading
  if (household === null) throw redirect({ to: "/onboarding" });  // no household
  return <div><h1>{household.name}</h1>/* ... */</div>;
}
```
> ⚠️ Three-state distinction: `undefined` = loading, `null` = no household, doc = ready.

Import path from `_auth/index.tsx` to convex api: `"../../../../../convex/_generated/api"` (5 levels up).

---

### `src/routes/_auth/onboarding.tsx` — Route `/onboarding`

Two tabs: "Create household" and "Join with invite".

- **Create**: `useMutation(api.households.createHousehold)` → `navigate("/dashboard")` + `trackEvent("household_created", { householdId })`
- **Join**: `useMutation(api.invites.acceptInvite)` → `navigate("/dashboard")` + `trackEvent("invite_accepted", { householdId })`

---

### `apps/web/src/lib/posthog.ts`

```typescript
import posthog from "posthog-js";

export function initPostHog(key: string, host: string) {
  posthog.init(key, {
    api_host: host,
    person_profiles: "identified_only",  // no anonymous profiles (app is behind auth)
    capture_pageview: false,             // TanStack Router handles navigation events
  });
}

export function identifyUser(userId: string, traits?: Record<string, unknown>) {
  posthog.identify(userId, traits);
}

export function resetUser() {
  posthog.reset();
}

export { posthog };
```

Call `identifyUser` after successful sign-in/sign-up. Call `resetUser` on sign-out.

---

### `apps/web/src/lib/analytics.ts`

Typed event registry + single `trackEvent` function:

```typescript
type AnalyticsEvents = {
  user_signed_in: Record<string, never>;
  user_signed_up: Record<string, never>;
  user_signed_out: Record<string, never>;
  household_created: { householdId: string };
  invite_accepted: { householdId: string };
  page_viewed: { path: string; title?: string };
};

export function trackEvent<T extends keyof AnalyticsEvents>(
  name: T,
  properties?: AnalyticsEvents[T],
): void {
  posthog.capture(name, properties);
}
```

---

### `apps/web/src/lib/logger.ts`

```typescript
export const log = {
  debug(message: string, context?: Record<string, unknown>) { /* console.debug in dev only */ },
  info(message: string, context?: Record<string, unknown>) { /* console.info */ },
  warn(message: string, context?: Record<string, unknown>) { /* console.warn */ },
  error(message: string, context?: Record<string, unknown>) {
    console.error(`[ERROR] ${message}`, context);
    if (import.meta.env.PROD) posthog.captureException(new Error(message), { extra: context });
  },
};
```

---

### `apps/web/src/lib/flags.ts`

```typescript
import { useFeatureFlagEnabled } from "posthog-js/react";

export const FLAGS = {
  // Add flag keys here as they are created in PostHog
  NEW_DASHBOARD: "new-dashboard",
} as const;

type FlagName = (typeof FLAGS)[keyof typeof FLAGS];

export function useFlag(flag: FlagName): boolean {
  return useFeatureFlagEnabled(flag) ?? false;  // default false = safe fail-closed
}
```

---

### `apps/web/src/components/LoadingScreen.tsx`

Full-viewport centered spinner. Stateless, no deps. Used in `<Suspense>` fallbacks and auth-loading states.

---

### `apps/web/src/components/ErrorBoundary.tsx`

Class component (required by React). Calls `log.error()` in `componentDidCatch`. Renders a "Something went wrong" fallback with a "Try again" button that resets the error state.

---

## Root `package.json` — add scripts

```json
"dev:web": "pnpm --filter @solenne/web dev",
"build:web": "pnpm --filter @solenne/web build",
```

---

## Formatting notes (Biome)

- Tab indentation, double quotes — matches existing codebase
- `noNonNullAssertion` rule is OFF (safe to use `!` for bootstrap assertions like `document.getElementById("root")!`)
- `apps/web/**` is covered by root biome config (no extra config needed)

---

## Verification

1. `pnpm install` — installs new deps into workspace
2. Run prerequisites (generator, Convex dashboard env vars, PostHog key)
3. `pnpm convex:dev` — watch for schema push; confirm `households`, `household_members`, `invite_tokens` tables appear in Convex dashboard
4. `pnpm dev:web` — Vite starts on `:5173`; `routeTree.gen.ts` is auto-generated on first run
5. `http://localhost:5173` → redirects to `/sign-in`
6. Sign up → `/onboarding` → create household → `/dashboard` shows household name
7. Hard refresh → session restored, still authenticated
8. Sign out → `/sign-in`
9. Sign back in → `/dashboard`
10. Invite flow: generate token from dashboard, accept in incognito window as new user → same household in Convex dashboard's `household_members` table
11. PostHog dashboard → confirm `user_signed_up`, `household_created` events appear with correct user identity
