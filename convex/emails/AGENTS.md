# Email templates

Transactional and lifecycle email templates for Solenne, sent via Resend.

## Files

The runtime templates live in `convex/lib/notification_email_templates.ts` (`renderNotificationEmail`). It is the source of truth for what users actually receive. The `.html` files in this directory are static design references — useful for previewing in Litmus, pasting into a Resend preview pane, or comparing against renderer output. They are not read at send time.

- `_layout.html` / `welcome.html` — full design references for a future, more elaborate brand layout. Not currently used by the renderer.
- `<purpose>.html` (e.g. `invite.html`, `due-reminder.html`) — placeholder files that point back to the renderer branch responsible for that email type. Keep one per active email type so the directory documents the live email surface. Retired legacy schema values, such as disabled historical notification types, do not need placeholders.

## Current design: text-only

V1 emails are intentionally plain — a single `<div dir="ltr">` with paragraph `<div>`s separated by `<div><br></div>`, modeled on the welcome email. No card chrome, no custom fonts, no inline color, no hidden preheader markup. URLs render inline as `Open Solenne: https://...` so they look like something a person would type in Gmail.

The richer design system (Fraunces wordmark, espresso CTA button, oat card, etc.) described in earlier revisions of this doc is on hold until we're ready to revisit branded email. The full reference markup is preserved in `_layout.html` and `welcome.html` for that future pass.

## From / reply-to

- Welcome: from `Glenn at Solenne <GLENN_EMAIL>`, reply-to `GLENN_EMAIL` (defaults to `glenn@solenne.life`).
- Everything else: from `Solenne <NOREPLY_EMAIL>`, reply-to `SUPPORT_EMAIL` (defaults to `noreply@solenne.life` and `support@solenne.life`).

Each non-welcome email also includes a short contextual support line near the bottom — written in the same voice as the welcome email's "reply to me" line, but pointing to `support@solenne.life`. Replies to the email work too, since reply-to routes there.

`isTransactional` in `convex/notifications.ts` still gates user prefs and the kill switch (welcome / invite / inviteAccepted bypass both), but no longer drives the from-address or reply-to.

## Voice

Solenne is a calm, opinionated assistant for family logistics. Emails should feel like that: warm, brief, never breathless.

- Address the reader directly ("you", first name where available).
- Short sentences. One idea per paragraph.
- No exclamation marks. No "🎉 You're in!". No marketing superlatives.
- Lead with what's true and useful for the reader, not what's exciting for us.
- Sign off as "The Solenne team" — never a fake personal name. (The welcome email is the deliberate exception: it's signed "— Glenn" because it really is from Glenn.)
- Emoji is allowed but rare — only when it carries real meaning. Default to none.

## Tokens

The renderer fully resolves all dynamic content server-side before passing `html` to `resend.emails.send` — no `{{...}}` placeholders survive into the final email. The placeholder html files in this directory are illustrative only.

Common values handled by the renderer:

- recipient first name — falls back to "there" when missing
- recipient email — included in `to`/footer where applicable
- `appUrl` — primary CTA destination
- `preferencesUrl` — account settings page where users manage email toggles
- `privacyUrl` — `https://solenne.life/privacy` (override via `PRIVACY_URL`)

Non-transactional emails include a `Manage email settings` link and a `Manage email settings: <url>` line in the plain-text body. Transactional emails (`welcome`, `invite`, `inviteAccepted`) intentionally omit it — those categories are not user-suppressible.

## Adding a new template

1. Add a new branch to `renderNotificationEmail` in `convex/lib/notification_email_templates.ts`. Pick the right `notificationType` literal in `convex/schema.ts` first.
2. Build the email as an array of `Block`s (`p`, `list`, `settings`). Reuse the existing helpers (`buildEmail`, `cleanRows`, `previewList`).
3. Add a placeholder `<purpose>.html` to this directory pointing back at the renderer.
4. Add a unit test in `convex/notifications.vitest.ts` asserting subject, preheader, and that no `{{` tokens leak through.
5. Test in Apple Mail (macOS + iOS), Gmail web, and Outlook web before shipping.
