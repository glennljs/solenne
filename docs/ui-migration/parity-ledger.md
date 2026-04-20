# Parity Ledger

| Current behavior | Prototype coverage | Migration action | Final destination | Deprecated code to remove | Status |
| --- | --- | --- | --- | --- | --- |
| Candidate flag form with category + comment | Missing | Preserve live behavior in the reskinned planning drawer and verify it on the operational inbox surface | `/inbox` drawer | Old planning drawer presentation branches once replaced | complete |
| Candidate confidence score display | Missing | Preserve live behavior in the reskinned planning drawer and inbox review surface | `/inbox` drawer | Duplicate confidence presentation helpers if replaced | complete |
| Create item from scratch drawer mode | Missing | Preserve live behavior through the shared branded drawer used by calendar and inbox | `/inbox` and `/calendar` drawer | Old drawer create-mode visuals after migration | complete |
| All-day toggle and timing validation | Missing | Preserve live behavior in the shared branded drawer | Shared planning drawer | Old field renderers and obsolete validation presentation branches | complete |
| Calendar month/week navigation and item detail | Partial | Preserve live data and item detail while porting the prototype month/week route body directly | `/calendar` | Old calendar header, grid, week, and day-detail wrapper presentation | complete |
| Invite handoff and auth redirects | Missing | Preserve live behavior while re-skinning auth forms | Auth + onboarding routes | Old auth-only styling wrappers after migration | complete |
| Forwarding-filter onboarding step | Partial | Keep live flow and merge prototype onboarding IA around it | `/onboarding` | Superseded onboarding presentation components and legacy forwarding-step UI wrappers | complete |
| Profile/account deletion/settings verification flows | Partial | Preserve live behavior in prototype settings layout | `/settings` | Old settings row/card wrappers and legacy settings UI imports | complete |
| Final signed-in IA (`/inbox` landing, `/calendar`, `/settings`) | Prototype shell has Inbox, Calendar, and Settings nav targets | Remove `/dashboard`, land signed-in users on `/inbox`, and keep shell navigation to live sibling routes | Signed-in shell + route tree | Old `/dashboard` route and Home nav model | complete |
| Single-member invite-partner CTA | Missing | Preserve live behavior and relocate it to the operational inbox route | `/inbox` | Old dashboard-specific wrapper after migration | complete |
| Route-level loading, error boundary, and suspense behavior | Missing | Preserve live behavior with shared loading state and existing root error boundary | Root + route surfaces | Old route-local loading shells only if replaced by shared recipes | complete |
| FYI vs action semantics and dismiss vs delete semantics | Missing | Preserve live behavior across the branded shared drawer and the remaining inbox/calendar surface conversion | Shared planning drawer and inbox/calendar surfaces | Old duplicated labels and action UIs after migration | complete |
