# How to remove the email preview test buttons

Temporary scaffolding lets the signed-in user mail themselves a fake version of every notification email from `Settings → Notifications`. Remove it before shipping by following the steps below in order. Every file mentioned has a `// TEMPORARY:` header to make it easy to find.

## 1. Delete the Convex mutation

```sh
rm convex/test_emails.ts
```

## 2. Delete the UI section

```sh
rm apps/web/src/components/routes/settings/EmailPreviewTestSection.tsx
```

## 3. Unwire the section from the Notifications tab

Edit `apps/web/src/components/routes/settings/NotificationSettingsSection.tsx`:

- Remove the import:

  ```ts
  import { EmailPreviewTestSection } from "./EmailPreviewTestSection";
  ```

- Replace the wrapper return with the original single-section form. The current shape is:

  ```tsx
  return (
    <div className="space-y-6">
      <SettingsSection ...>
        ...
      </SettingsSection>
      <EmailPreviewTestSection />
    </div>
  );
  ```

  Change it back to:

  ```tsx
  return (
    <SettingsSection ...>
      ...
    </SettingsSection>
  );
  ```

  (i.e. drop the `<div className="space-y-6">` wrapper and the `<EmailPreviewTestSection />` line.)

## 4. Remove the test mock entry

Edit `apps/web/src/test/settingsRoute.test.tsx` and delete the `test_emails` block from the mocked `api`:

```ts
test_emails: {
  sendTestNotificationEmail: { name: "sendTestNotificationEmail" },
},
```

## 5. Regenerate Convex types and verify

```sh
npx convex codegen        # drops test_emails from convex/_generated/api.d.ts
npx tsc --noEmit -p convex/tsconfig.json
cd apps/web && npx tsc --noEmit
npx vitest run            # run from repo root for convex tests
cd apps/web && npx vitest run   # run for web tests
```

All four commands should pass with no errors.

## 6. Delete this file

```sh
rm convex/emails/REMOVE_TEST_PREVIEWS.md
```

## Sanity check — nothing should match these greps after removal

```sh
git grep -n "test_emails"
git grep -n "EmailPreviewTestSection"
git grep -n "sendTestNotificationEmail"
```
