# Email templates

Transactional and lifecycle email templates for Solenne, sent via Resend.

## Files

The runtime templates live in `convex/lib/notification_email_templates.ts` (`renderNotificationEmail`). It is the source of truth for what users actually receive. The `.html` files in this directory are static design references — useful for previewing in Litmus, pasting into a Resend preview pane, or comparing against renderer output. They are not read at send time.

- `_layout.html` — full design reference for the shared shell (wordmark, card, CTA, sign-off, legal footer). Mirror any changes here when you change `renderShell()` in the renderer.
- `welcome.html` — full design reference for the welcome email. Mirrors the welcome branch of `renderNotificationEmail`.
- `<purpose>.html` (e.g. `invite.html`, `due-reminder.html`) — placeholder files that point back to the renderer branch responsible for that email type. Keep one per `notificationType` literal so the directory documents the full email surface.

## Voice

Solenne is a calm, opinionated assistant for family logistics. Emails should feel like that: warm, brief, never breathless.

- Address the reader directly ("you", first name where available).
- Short sentences. One idea per paragraph.
- No exclamation marks. No "🎉 You're in!". No marketing superlatives.
- Lead with what's true and useful for the reader, not what's exciting for us.
- Sign off as "The Solenne team" — never a fake personal name.

## Design

The visual language matches the marketing site (`apps/marketing/src/styles.css`). Use hex equivalents — email clients don't reliably support CSS custom properties or `hsl()`.

### Palette

| Role | Token | Hex |
| --- | --- | --- |
| Page background | cream | `#faf8f3` |
| Card surface | white | `#ffffff` |
| Borders / dividers | oat | `#e3ddd1` |
| Body text | espresso-75 | `#4a4334` |
| Headings / wordmark | espresso | `#1e1b15` |
| Muted / footer | espresso-50 | `#7d7464` |
| Accent (use sparingly) | sage-dark | `#3f5b41` |

The primary button is espresso (`#1e1b15`) with cream text (`#faf8f3`). Use one CTA per email.

### Type

- **Display / headings / wordmark**: `'Fraunces', Georgia, serif`, weight 500–600, tight letter-spacing (`-0.02em` for h1).
- **Body**: `'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`, weight 400 (500–600 for emphasis).
- Web fonts load via `<link>` to Google Fonts. Apple Mail and Gmail web render them; everywhere else falls back gracefully — that's why fallbacks are required.
- Sizes: h1 30px/38px (mobile 26px/32px), body 16px/26px, small 14px/22px, footer 12px/18px.

### Layout

- 560px max width card, centered on a cream page.
- 16px border radius on the card, 1px oat border.
- 48px horizontal padding desktop, 24px on mobile (handled by the `.px` class media query).
- Generous vertical rhythm — 32px between sections, 40px at the top/bottom of the card.
- Dividers are 1px solid oat (`#e3ddd1`), never gray.

## Technical constraints

These are not stylistic choices — email clients break without them.

- **Table-based layout.** Outlook and many Gmail clients ignore flexbox/grid. Use nested `<table role="presentation">` with `cellpadding="0" cellspacing="0" border="0"`.
- **Inline styles only.** `<style>` tags work in some clients (used here for media queries and link color), but every visual style must also be inline to survive stripping.
- **No external CSS, no JavaScript, no `<form>`, no SVG.** Use raster images if needed.
- **Hex colors only.** No `hsl()`, no CSS variables.
- **Hidden preheader** at the top of `<body>` controls the inbox preview line. Always set it — it's the second thing users see after the subject.
- **Buttons** are `<a>` inside a colored `<td>` — not `<button>`. Set `display:inline-block` + padding on the `<a>`, and `mso-padding-alt` + `mso-line-height-rule:exactly` on the `<td>` so Outlook desktop renders the hit area correctly.
- **`role="presentation"`** on layout tables so screen readers skip them.
- **Light-mode locked.** We declare `color-scheme: light` and `supported-color-schemes: light` to prevent Gmail/Apple Mail from auto-inverting the cream palette into something muddy. Revisit if/when we design a dark variant.

## Tokens

Templates use `{{tokenName}}` placeholders. Substitute server-side before passing `html` to `resend.emails.send` — do not rely on Resend's broadcast variables for transactional sends.

Common tokens:

- `{{firstName}}` — fall back to "there" if missing
- `{{email}}` — recipient email, shown in the footer
- `{{appUrl}}` — primary CTA destination
- `{{preferencesUrl}}` — account settings page where users manage email toggles
- `{{privacyUrl}}` — `https://solenne.life/privacy`

For V1 notification emails, point users to account settings so they can manually toggle notification categories.

## Legal footer

Every email rendered by `renderShell()` includes a small muted footer below the sign-off:

- `manage email settings` link (only when `preferencesUrl` is passed — i.e. non-transactional categories)
- `privacy` link (always; defaults to `https://solenne.life/privacy`, override via the `PRIVACY_URL` env var)
- `Sent to {{email}}.` line (only when `recipientEmail` is passed)

Lifecycle/transactional emails (`welcome`, `invite`, `inviteAccepted`) intentionally omit the manage-settings link — those categories are not user-suppressible.

## Adding a new template

1. Add a new branch to `renderNotificationEmail` in `convex/lib/notification_email_templates.ts`. Pick the right `notificationType` literal in `convex/schema.ts` first.
2. Reuse `renderShell` for the chrome. Use `renderRowList` for a flat list of titles or `renderSteps` for a numbered onboarding-style block.
3. Add a placeholder `<purpose>.html` to this directory pointing back at the renderer. If the layout deviates from `_layout.html`, also drop a full static reference (like `welcome.html`).
4. Add a unit test in `convex/notifications.vitest.ts` asserting subject, preheader, and that no `{{` tokens leak through.
5. Test in Apple Mail (macOS + iOS), Gmail web, and Outlook web before shipping. Litmus or Email on Acid for broader coverage if the change is structural.
