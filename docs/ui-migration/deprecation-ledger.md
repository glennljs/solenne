# Deprecation Ledger

| Legacy surface | Replacement | Removal trigger | Status | Removed in iteration |
| --- | --- | --- | --- | --- |
| `apps/web/src/components/ui/*` | `@solenne/ui` primitives and recipes | Remove after each consumer migrates | removed | Iteration 16 |
| Stale shadcn scaffold config and Biome exclusion for `apps/web/src/components/ui` | `@solenne/ui` ownership plus normal source checks | Remove after the app-local wrapper directory is deleted | removed | Iteration 17 |
| Route-local Tailwind loading spinner shell | `@solenne/ui` `LoadingState` recipe | Remove after all route loading and suspense fallbacks use the shared recipe | removed | Iteration 18 |
| Divergent post-migration signed-in shell frame and mobile bottom nav | Prototype `AppLayout` frame structure adapted to TanStack Router | Remove after exact shell correction lands | removed | Iteration 19 |
| Migration-specific Settings `PageFrame/PageSplit/SettingsRow` route composition and section wrappers | Prototype `SettingsPage` tab structure adapted to live Convex data/actions | Remove after exact Settings correction lands | removed | Iteration 20 |
| `/dashboard` route and transitional data-backed Home dashboard | `/inbox` signed-in landing route | Remove after product decision to skip Home dashboard | removed | Iteration 21 |
| Dashboard-named operational inbox component wrappers | Prototype `CandidateQueue`, `OverdueItems`, `UpcomingItems`, and household blocks adapted inside `/inbox` | Remove after Inbox exact-port correction lands | removed | Iteration 21 |
| Migration-created calendar semantic component layer | Prototype `CalendarPage` month/week body adapted inside the route | Remove after Calendar exact-port correction lands | removed | Iteration 21 |
| Legacy settings imports from `@/components/ui/{button,input,label,select,alert-dialog}` | `@solenne/ui` primitives and recipes | Remove after settings surface conversion | removed | Iteration 3 |
| Legacy auth and create/join onboarding imports from `@/components/ui/{button,input,label}` | `@solenne/ui` primitives and recipes | Remove after auth and create/join onboarding conversion | removed | Iteration 4 |
| Onboarding tab chooser dependency on app-local `toggle-group` | Branded radio-style tab switcher | Remove after onboarding chooser conversion | removed | Iteration 4 |
| Forwarding onboarding imports from `@/components/ui/{badge,button,card}` | `@solenne/ui` primitives and recipes | Remove after forwarding onboarding conversion | removed | Iteration 5 |
| Calendar header dependency on app-local button wrapper | `@solenne/ui` buttons inside branded calendar header | Remove after calendar shell/header conversion | removed | Iteration 6 |
| Planning drawer imports from `@/components/ui/{sheet,input,select}` | `@solenne/ui` `Sheet`, `Input`, `Select`, `Textarea`, `Label`, and `Button` | Remove after shared drawer conversion | removed | Iteration 7 |
| Legacy app-local `sheet` wrapper file | `@solenne/ui` `Sheet` primitive | Remove after final consumer migrates | removed | Iteration 7 |
| Calendar day-detail dependency on app-local button wrapper | `@solenne/ui` buttons and recipes | Remove after day-detail migration slice | removed | Iteration 7 |
| Raw route-local calendar month/week body blocks | Semantic calendar body components on top of the branded system | Remove after calendar body conversion | removed | Iteration 10 |
| Operational inbox/dashboard imports from `@/components/ui/{button,input,label,badge,card}` | `@solenne/ui` primitives and recipes | Remove after inbox leaf cleanup | removed | Iteration 8 |
| Hardcoded household member color palette in the operational inbox | Token-driven `AssigneeChip` styling | Remove after household summary normalization | removed | Iteration 11 |
| Raw inbox review section header/count markup | Shared `SectionHeader` recipe | Remove after inbox review normalization | removed | Iteration 11 |
| Raw inbox review action button styling | Shared `Button` primitive variants | Remove after inbox review action normalization | removed | Iteration 11 |
| Duplicated local inbox item/review card structures | Shared `ItemCard` recipe | Remove after inbox card extraction | removed | Iteration 12 |
| Parallel inbox item/review icon and type visual maps | Shared dashboard item-visual map | Remove after inbox card extraction | removed | Iteration 12 |
| Duplicated signed-in route page frame and two-column wrapper grids | Shared `PageFrame` and `PageSplit` recipes | Remove after inbox/calendar/settings route layout extraction | removed | Iteration 13 |
| Route-local inbox section intro description markup | Descriptive `SectionHeader` recipe support | Remove after inbox section intro normalization | removed | Iteration 14 |
| Route-local pending invite card structure | Shared `ItemCard` recipe | Remove after pending invite normalization | removed | Iteration 14 |
| Route-local inbox section header + list body wrappers | Shared `SectionStack` recipe | Remove after inbox list section composition extraction | removed | Iteration 15 |
| Error boundary dependency on app-local button wrapper | `@solenne/ui` button | Remove after error boundary migration | removed | Iteration 8 |
| Remaining Material Symbols usage and CSS hooks outside the shell | `lucide-react` icons | Remove after inbox, calendar, settings, and drawer surfaces stop using Material Symbols | removed | Iteration 8 |
| Legacy signed-in shell chrome and old nav semantics | Prototype-style shell built from `@solenne/ui` and final route IA | Remove after shell cutover | removed | Iteration 2 |
| Old `/dashboard` operational inbox role | `/dashboard` Home + `/inbox` operational inbox | Remove after route split lands | removed | Iteration 2 |
| Old Inter/Noto Serif web font imports | `Fraunces + DM Sans` font stack | Remove after typography cutover lands in live web | removed | Iteration 2 |
| Migration-created shared route recipes (`ItemCard`, `PageFrame`, `PageSplit`, `SectionStack`, `SettingsRow`) | Direct prototype-exact route structures plus the remaining stable `@solenne/ui` primitives/recipes | Remove after the exact-port route corrections eliminate their final consumers | removed | Iteration 23 |
