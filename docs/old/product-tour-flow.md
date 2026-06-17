# Product Tour Flow

This is the source-of-truth contract for the signed-in web product tour. Future UI changes should preserve this flow unless the product tour is intentionally redesigned.

## Entry Points

- Auto-start: `ProductTourProvider` starts the tour on `/inbox` after a short delay when all of these are true:
  - the current user is loaded,
  - the current household is loaded,
  - `user.onboardingCompletedAt` is set,
  - neither `user.productTourCompletedAt` nor `user.productTourSkippedAt` is set,
  - the active route pathname is `/inbox`.
- Manual replay: Settings -> Account -> Help -> Product tour resets the user's tour timestamps, starts the tour, and navigates back to `/inbox`.
- Persistence:
  - finishing the tour calls `api.users.completeProductTour`,
  - skipping or closing the tour calls `api.users.skipProductTour`,
  - manual replay calls `api.users.resetProductTour`.

## Step Contract

The Joyride step order is fixed:

| Index | Step ID | Target | Purpose |
| --- | --- | --- | --- |
| 0 | `welcome` | `body` | Introduce Solenne and set expectations. |
| 1 | `forwarding` | `[data-tour-id="tour-forwarding"]` | Show the household forwarding address in the inbox. |
| 2 | `candidates` | `[data-tour-id="tour-candidate-queue"]` | Explain extracted suggestions awaiting review. |
| 3 | `sections` | `[data-tour-id="tour-inbox-sections"]` | Explain approved items grouped by urgency/status. |
| 4 | `ask` | `tour-nav-ask-mobile` or `tour-nav-ask-desktop` | Introduce Ask Sol for plain-language questions and task creation. |
| 5 | `calendar` | `tour-nav-calendar-mobile` or `tour-nav-calendar-desktop` | Show that the same items also appear in calendar view. |
| 6 | `settings` | `tour-household-settings-mobile` or `tour-household-settings-desktop` | Point users to household invites, forwarding, and notifications. |

The mobile `ask`, `calendar`, and `settings` steps open the mobile navigation drawer before Joyride resolves their targets.

## Required Anchors

The tour depends on these stable `data-tour-id` attributes:

- `tour-forwarding` on the inbox forwarding hint.
- `tour-candidate-queue` wrapping the candidate review queue.
- `tour-inbox-sections` wrapping the inbox sections and empty state.
- `tour-nav-ask-desktop` on the desktop Ask Sol sidebar link.
- `tour-nav-ask-mobile` on the mobile Ask Sol drawer link.
- `tour-nav-calendar-desktop` on the desktop calendar sidebar link.
- `tour-nav-calendar-mobile` on the mobile calendar drawer link.
- `tour-household-settings-desktop` on the desktop household/settings link.
- `tour-household-settings-mobile` on the mobile household/settings drawer link.

If a visible surface is redesigned, move the matching anchor with the user-facing surface. Do not remove an anchor unless the matching step is also updated.

## Empty Inbox Behavior

The tour must work for new households with no real candidates or items:

- When `isDemoPreviewActive` is true and real candidates are empty, the inbox uses demo candidates.
- When `isDemoPreviewActive` is true and real items are empty, or real items do not populate the visible tour sections, the inbox uses demo items.
- Demo rows must cover the candidate queue plus these visible sections: overdue, needs action, and upcoming events.
- Real rows take priority over demo rows when they already populate the relevant tour surfaces.

## Analytics

The provider emits:

- `product_tour_started` with `trigger: "auto"` or `trigger: "manual"`.
- `product_tour_step_viewed` with `stepId` and `stepIndex` whenever a step is first shown.
- `product_tour_completed` when finished.
- `product_tour_skipped` with `atStepIndex` when skipped or closed.

## Regression Checks

Before shipping UI changes touching the inbox, sidebar, settings, onboarding completion, or tour provider, run:

```sh
pnpm --filter @solenne/web test -- ProductTour tourDemoData shellRoutes settingsRoute
```

For visual changes, also manually replay the tour from Settings on desktop and mobile widths and confirm every tooltip targets the intended visible surface.
