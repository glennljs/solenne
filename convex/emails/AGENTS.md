# Email templates

Transactional and lifecycle email templates for Solenne, sent via Resend.

## Files

- `_layout.html` — copy-paste skeleton for new templates. Includes the brand wordmark, card shell, CTA button, sign-off, and legal footer. Replace `{{TOKENS}}` for the body content.
- `<purpose>.html` — one file per email (e.g. `welcome.html`, `invite.html`, `digest.html`). Templates are self-contained — do not factor shared markup into partials, since email clients don't support includes and inlining at send time adds complexity we don't need yet.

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
- **Buttons** are `<a>` inside a colored `<td>` — not `<button>`. Always include `display:inline-block` and explicit padding so Outlook renders the hit area.
- **`role="presentation"`** on layout tables so screen readers skip them.
- **Light-mode locked.** We declare `color-scheme: light` and `supported-color-schemes: light` to prevent Gmail/Apple Mail from auto-inverting the cream palette into something muddy. Revisit if/when we design a dark variant.

## Tokens

Templates use `{{tokenName}}` placeholders. Substitute server-side before passing `html` to `resend.emails.send` — do not rely on Resend's broadcast variables for transactional sends.

Common tokens:

- `{{firstName}}` — fall back to "there" if missing
- `{{email}}` — recipient email, shown in the footer
- `{{appUrl}}` — primary CTA destination
- `{{unsubscribeUrl}}` — required for marketing/lifecycle, optional for hard transactional
- `{{privacyUrl}}` — `https://solenne.com/privacy`

When sending, also set the `List-Unsubscribe` header for any non-transactional email.

## Adding a new template

1. Copy `_layout.html` to `<purpose>.html`.
2. Replace the `{{HEADLINE}}`, `{{INTRO_PARAGRAPH}}`, `{{SECTION_CONTENT}}`, `{{CTA_URL}}`, `{{CTA_LABEL}}`, `{{SIGNOFF}}`, and `{{PREHEADER}}` tokens with literal copy.
3. Keep the wordmark, card shell, and legal footer intact.
4. Test in Apple Mail (macOS + iOS), Gmail web, and Outlook web before shipping. Litmus or Email on Acid for broader coverage if the change is structural.
