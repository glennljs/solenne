# Solenne Web App — Build Plan

## Context

Solenne is a family operations app that consolidates messy family communications into one actionable household plan. A marketing site exists at `/` with a waitlist. We need to build the actual app as a mobile-first web app alongside it, then later build native mobile separately.

Two clickable prototypes (`prototype/index.html` for mobile, `prototype/webapp.html` for desktop) serve as the visual spec. The archived product spec lives in `docs/old/old-spec.md`.

**Key decisions made:**
- **Auth:** Convex Auth — zero cost, platform-agnostic (works with future SwiftUI/React Native), auth data lives in Convex DB alongside app data
- **Data:** Mock data first — hardcoded data from prototypes to ship UI fast. Wire to Convex in a dedicated phase after all screens are built
- **Billing (future):** Direct Stripe integration when needed — Convex Auth doesn't constrain this

---

## Frontend Code Guidelines

All agents writing frontend code must follow these principles:

1. **SLAP (Single Level of Abstraction)** — Each component's JSX should read like a table of contents. No deeply nested `<div>` trees. Extract semantic sub-components so the parent reads clearly (e.g. `<StatsBar />`, `<FilterChips />`, `<CardGrid />`).

2. **Reusable components** — Extract when a pattern appears twice or when it improves readability. Don't abstract prematurely for a single use.

3. **Design config in variables** — Colors, spacing tokens, and brand values live in `styles.css` `@theme` or `lib/constants.ts`. No scattered hardcoded values across components.

4. **No magic numbers in Tailwind** — Use Tailwind's scale (`gap-3`, `p-4`, `rounded-xl`), not arbitrary values (`gap-[13px]`, `m-[10px]`). Exception: truly one-off values that don't fit the scale (e.g. sidebar width).

5. **Colocate types** — Define component prop types in the same file. Only extract to a shared location for types used across multiple files (e.g. `Item`, `Member`).

6. **Composition over props sprawl** — If a component exceeds 5-6 props, use children/slots or break into smaller pieces.

7. **Consistent naming** — PascalCase components, filename matches export. `ActionCard.tsx` exports `ActionCard`. No `index.tsx` barrel files.

8. **Named arrow function exports** — Always use `export const Component = () => {}`. No `function` declarations, no `export default`.

---

## Architecture: Single Project, Route-Segmented

Keep everything in one Vite project. TanStack Router handles both marketing (`/`, `/privacy`) and app (`/app/*`) routes. Code-splitting ensures marketing visitors never download app code.

**Why not a monorepo:** Same Convex deployment, same design tokens, same Tailwind config. A monorepo adds tooling overhead with no benefit at this scale.

---

## Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | Vite + React 19 | Already in place |
| Routing | TanStack Router (file-based) | Vite plugin for auto route tree |
| Styling | Tailwind CSS v4 + shadcn/ui | shadcn `new-york` style, mapped to Solenne tokens |
| Backend | Convex | Already deployed, schema will be expanded |
| Auth | Convex Auth (`@convex-dev/auth`) | Zero cost, platform-agnostic (works with future SwiftUI/RN), auth data lives in Convex DB |
| Linting | Biome | Already configured (tabs, double quotes) |
| Package manager | pnpm | Already in use |

---

## Phase 0: Infrastructure Setup

### 0.1 Install dependencies
```
pnpm add @tanstack/react-router @tanstack/router-plugin @convex-dev/auth @auth/core
pnpm add -D @tanstack/router-devtools
```

### 0.2 Update configs

**`vite.config.ts`** — Add TanStack Router plugin + path alias:
```ts
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
// ...
plugins: [TanStackRouterVite(), react(), tailwindcss()],
resolve: { alias: { "@": path.resolve(__dirname, "src") } }
```

**`tsconfig.json`** — Add path alias:
```json
"paths": { "@/*": ["./src/*"] }
```

### 0.3 Initialize shadcn/ui
```
pnpm dlx shadcn@latest init
```
Config: `new-york` style, `src/styles.css` as CSS file, path aliases `@/components`, `@/lib/utils`.

Install initial components:
```
pnpm dlx shadcn@latest add button card badge sheet command tabs checkbox avatar dropdown-menu scroll-area tooltip popover toggle-group separator
```

### 0.4 Set up route structure

Move existing marketing content into routes:

```
src/routes/
  __root.tsx              -> Root layout (ConvexAuthProvider, fonts)
  index.tsx               -> Marketing landing page (from current App.tsx)
  privacy.tsx             -> Privacy policy (from PrivacyPolicyPage)
  signin.tsx              -> Custom sign-in page (built with shadcn)
  app.tsx                 -> App layout route (auth guard + AppShell)
  app/
    index.tsx             -> Redirect /app -> /app/inbox
    inbox.tsx             -> Action Inbox
    calendar.tsx          -> Calendar
    tasks.tsx             -> Tasks
    digest.tsx            -> Weekly Digest
    settings.tsx          -> Settings
```

### 0.5 Reorganize existing components

Move marketing components to `src/components/marketing/` for clean separation. App components go in `src/components/app/`.

### 0.6 Extend design tokens in `src/styles.css`

Add all prototype tokens (child colors, sidebar colors, extended palette) and map to shadcn's CSS variable names (`--primary`, `--secondary`, etc.) so shadcn components inherit the Solenne palette.

### 0.7 Verify marketing site still works at `/`

**Critical files:**
- `vite.config.ts`
- `tsconfig.json`
- `src/main.tsx`
- `src/styles.css`
- `src/routes/__root.tsx` (new)
- `src/routes/index.tsx` (new, from App.tsx)

---

## Phase 1: App Shell + Navigation

### 1.1 Build the responsive app shell

`src/components/app/AppShell.tsx` — flexbox layout that renders:
- **Desktop (>=768px):** Dark sidebar (240px) + topbar + content area + optional detail panel
- **Mobile (<768px):** Topbar + content area + frosted bottom tab bar (72px)

### 1.2 Components to build

| Component | File | Description |
|-----------|------|-------------|
| Sidebar | `src/components/app/Sidebar.tsx` | Dark nav with logo, nav items, user footer |
| BottomTabs | `src/components/app/BottomTabs.tsx` | Frosted glass tab bar, 5 items |
| TopBar | `src/components/app/TopBar.tsx` | Page title, subtitle, search trigger, notification bell |
| DetailPanel | `src/components/app/DetailPanel.tsx` | Desktop: right-side slide panel (420px) |
| DetailSheet | `src/components/app/DetailSheet.tsx` | Mobile: shadcn Sheet, side="bottom" |

### 1.3 Nav items
Inbox, Calendar, Tasks, Digest, Settings — each maps to `<Link to="/app/{route}">`. Active state from current route match.

### 1.4 Placeholder screens
Each route file renders a heading + empty state so end-to-end navigation is testable.

---

## Phase 2: Mock Data Layer

All screens use hardcoded mock data first — same data from the prototypes. This ships UI fast without backend coupling.

### 2.1 Create mock data module

`src/lib/mock-data.ts` — export all constants:
- `FAMILY` — The Lees (Glenn, Sarah, Emma, Liam) with roles, initials, colors
- `ITEMS` — 10 extracted items from prototypes (soccer registration, pickup change, field trip, etc.)
- `BADGE_MAP` — type -> label/color mapping
- `CHILD_COLORS` — emma/liam/family color map
- `SCHEDULES` — calendar events by day
- `TASKS` — my tasks + everyone's tasks
- `DIGEST` — weekly digest data (hero stats, sections)
- `NOTIFICATIONS` — unread notification list

### 2.2 Hooks (mock versions)

```
src/hooks/
  useMediaQuery.ts         -> Responsive breakpoint detection
  useCurrentHousehold.ts   -> Returns mock FAMILY data (swap to Convex query later)
  useCurrentMember.ts      -> Returns mock "Glenn" member (swap later)
```

---

## Phase 3: Action Inbox (core screen)

1. **Stats bar** — 4 metric cards (needs attention, upcoming, captured, completed)
2. **Filter chips** — All / child-specific, controlled via URL search param `?child=emma`
3. **ActionCard** — Type badge, title, child dot, urgency indicator, due date, action hint, source line, left border colored by type
4. **Cards grid** — Sections: Needs Attention -> Coming Up -> Recently Captured. Responsive grid (`repeat(auto-fill, minmax(340px, 1fr))`)
5. **Detail panel/sheet** — Type badge, title, info grid (for, date, location, assigned to, action), change flag, source email box, AI confidence bar, approve/dismiss buttons
6. **State** — Filter in URL `?child=emma`, detail item ID in URL `?detail=itemId`

---

## Phase 4: Calendar

1. **Header** — Month display, prev/next nav, Week/Month toggle
2. **Week strip** — Horizontal on mobile, vertical sidebar on desktop. Day numbers, colored dots for events, event count
3. **All-day strip** — Colored chips for all-day items
4. **Day timeline** — Time column + colored event blocks with connector lines

---

## Phase 5: Tasks

1. **Toggle** — My Tasks / Everyone's via URL param `?view=mine`
2. **Task list** — Grouped by due date (Due Soon / This Week). Two-column on desktop, single column on mobile
3. **Task item** — Checkbox, title (strikethrough on complete), child dot, due date, assignee
4. **Completion** — local state toggle (swap to Convex mutation later)

---

## Phase 6: Weekly Digest

1. **Hero card** — Dark gradient, week range, headline, stats (items captured, need action, events)
2. **Section cards** — Don't Forget, Schedule Changes, Looking Ahead. Two-column grid on desktop

---

## Phase 7: Settings

1. **Profile header** — Family member avatars + household name + plan badge
2. **Family members** — List with initials, name, role, age
3. **Connected accounts** — Gmail/Outlook/Google Calendar with status badges
4. **Preferences** — Notifications, Privacy & Data, Digest Settings, Caregiver Access

---

## Phase 8: Command Palette + Notifications

1. **CommandPalette** — shadcn `Command` component, `Cmd+K` trigger, search across items/members/screens
2. **NotificationPopover** — shadcn `Popover` on bell icon, lists recent notifications

---

## Phase 9: Polish

1. Responsive audit at 375px, 768px, 1024px, 1440px
2. Animations (card hover, panel slide, bottom sheet spring, staggered list entry)
3. Empty states for each screen
4. Biome lint pass
5. Update Netlify `_redirects` for `/app/*` SPA routing

---

## Phase 10: Convex Auth + Schema Wiring

After all screens are built and polished with mock data, swap to real backend.

### 10.1 Convex Auth setup

1. Run `npx @convex-dev/auth` to scaffold auth files
2. Create `convex/auth.ts` — configure providers:
   ```ts
   import Google from "@auth/core/providers/google";
   import { convexAuth } from "@convex-dev/auth/server";

   export const { auth, signIn, signOut, store } = convexAuth({
     providers: [Google],
   });
   ```
3. Set Google OAuth env vars on Convex:
   ```
   npx convex env set AUTH_GOOGLE_ID <client-id>
   npx convex env set AUTH_GOOGLE_SECRET <client-secret>
   ```
4. Update `__root.tsx`: replace `ConvexProvider` with `ConvexAuthProvider` from `@convex-dev/auth/react`
5. Create `convex/http.ts` — register auth HTTP routes
6. Build custom sign-in page at `/signin` using shadcn (Google button + optional email/password)
7. `app.tsx` layout route: check auth, redirect to `/signin` if unauthenticated

**Auth tables auto-created by `@convex-dev/auth`:**
- `users` — user profiles (customizable with extra fields)
- `authAccounts` — links users to providers (Google, password, etc.)
- `authSessions` — active sessions across devices

### 10.2 Convex schema expansion

Expand `convex/schema.ts` (keeping existing `waitlist` table, spreading `authTables`):

```ts
import { authTables } from "@convex-dev/auth/server";

export default defineSchema({
  ...authTables,   // users, authAccounts, authSessions
  waitlist: ...,   // existing
  // App tables below
});
```

| Table | Purpose | Key indexes |
|-------|---------|-------------|
| `households` | Family unit | `by_createdBy` |
| `members` | Parents, children, caregivers | `by_householdId`, `by_userId` |
| `sources` | Connected email accounts | `by_householdId` |
| `messages` | Ingested emails | `by_householdId`, `by_householdId_and_status` |
| `items` | **Core table** — extracted events, tasks, deadlines, etc. | `by_householdId`, `by_householdId_and_status`, `by_householdId_and_type`, `by_householdId_and_childId`, `by_householdId_and_dueDate` |
| `reminders` | Scheduled reminders | `by_remindAt_and_sent` |
| `notifications` | In-app notifications | `by_memberId`, `by_memberId_and_read` |
| `digests` | Weekly digest snapshots | `by_householdId_and_weekStart` |

Design notes:
- `members.userId` references `users._id` (from authTables) for adult members. Children have no userId.
- Auth identity derived server-side via `ctx.auth.getUserIdentity()` — never accepted as function argument
- No unbounded arrays — child items are rows in `items`, not arrays in `households`
- Separate high-churn tables (notifications, reminders) from stable data

### 10.3 Convex functions

```
convex/
  auth.ts          -> Convex Auth config (providers, callbacks)
  http.ts          -> HTTP router with auth endpoints
  households.ts    -> getForCurrentUser, create
  members.ts       -> listByHousehold, create, update
  items.ts         -> listByHousehold (with filters), approve, dismiss, complete, update
  notifications.ts -> listUnread, markRead
  digests.ts       -> getLatest
  seed.ts          -> Seed data matching mock-data.ts for dev/testing
```

### 10.4 Swap mock -> Convex

Replace mock data imports in hooks with real Convex queries:
- `useCurrentHousehold` -> `useQuery(api.households.getForCurrentUser)`
- `useCurrentMember` -> `useQuery(api.members.getCurrent)`
- Inbox/Calendar/Tasks/Digest screens -> `useQuery(api.items.listByHousehold, { ... })`
- Task completion -> `useMutation(api.items.complete)`
- Add loading skeletons for Convex query pending states

---

## File Organization

```
src/
  routes/                        -> TanStack Router file-based routes
    __root.tsx                   -> Providers (ConvexAuthProvider after Phase 10)
    index.tsx                    -> Marketing landing page
    privacy.tsx                  -> Privacy policy
    signin.tsx                   -> Custom sign-in page (Phase 10)
    app.tsx                      -> App layout (auth guard + AppShell)
    app/                         -> App screens
  components/
    marketing/                   -> Existing landing page components (moved)
    app/                         -> App shell: Sidebar, BottomTabs, TopBar, DetailPanel, etc.
    inbox/                       -> StatCards, FilterChips, ActionCard, ActionCardGrid
    calendar/                    -> WeekStrip, DayTimeline, AllDayStrip
    tasks/                       -> TaskItem, TaskList
    digest/                      -> DigestHero, DigestSection
    settings/                    -> FamilyMembers, ConnectedAccounts
    ui/                          -> shadcn/ui primitives (auto-generated)
  hooks/                         -> useMediaQuery, useCurrentHousehold, useCurrentMember
  lib/
    utils.ts                     -> shadcn cn() utility
    mock-data.ts                 -> Hardcoded prototype data (used until Phase 10)
    constants.ts                 -> Badge maps, type labels, child color maps
  styles.css                     -> Extended design tokens + shadcn CSS vars
  main.tsx                       -> Router creation + providers
  routeTree.gen.ts               -> Auto-generated by TanStack Router
convex/                          -> (expanded in Phase 10)
  schema.ts                      -> Full MVP schema (with authTables spread)
  auth.ts                        -> Convex Auth config (Google OAuth + optional password)
  http.ts                        -> HTTP router with auth endpoints
  households.ts / members.ts / items.ts / notifications.ts / digests.ts / seed.ts
```

---

## Verification

### After Phases 0-9 (UI complete with mock data):
1. `pnpm dev` — marketing site renders at `/`, app shell at `/app`
2. Navigate all 5 app routes via sidebar (desktop) and bottom tabs (mobile)
3. Resize browser to verify responsive breakpoint transition at 768px
4. Click action card -> detail panel opens (desktop) / bottom sheet opens (mobile)
5. Filter by child -> URL updates, cards filter locally
6. Check a task -> strikethrough animation, local state toggle
7. `Cmd+K` -> command palette opens with search
8. `pnpm lint` passes with no errors

### After Phase 10 (Convex wired):
9. Sign in with Google -> redirects to `/app/inbox`
10. All screens load data from Convex (loading skeletons visible briefly)
11. Task completion persists across refresh
12. Approve/dismiss actions update item status in Convex dashboard
13. Sign out -> redirects to `/signin`
