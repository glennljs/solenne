# Marketing App Instructions

## Purpose

`apps/marketing` owns the public Solenne website. It is responsible for acquisition, messaging, waitlist capture, and public trust/legal pages.

## What Belongs Here

- Public landing pages and conversion flows.
- Waitlist UI and other unauthenticated Convex-backed public interactions.
- Marketing-only layout, copy, and assets.

## What Does Not Belong Here

- Signed-in product workflows, household app state, or internal product navigation.
- Backend business logic beyond calling public Convex functions.
- Canonical product documentation.

## Local Conventions

- This app reads Vite env values from the repo root via `vite.config.ts`.
- Keep this app optimized for public-site concerns: clarity, performance, and low auth complexity.
- If a feature is only meaningful after sign-in, it likely belongs in `apps/web`, not here.

## SEO and Pre-Rendering

The marketing app is a Vite React app that pre-renders known public routes at build time for SEO.

- `pnpm --filter @solenne/marketing build` runs three steps:
  1. `vite build` creates the browser assets in `apps/marketing/dist`.
  2. `vite build --ssr src/entry-server.tsx --outDir dist-ssr` creates a temporary Node-renderable React entry.
  3. `node scripts/prerender.mjs` imports `dist-ssr/entry-server.js` and writes static HTML files into `apps/marketing/dist`.
- `dist-ssr/` is a build-time artifact only. Netlify does not publish it because `netlify.toml` publishes `apps/marketing/dist`.
- The deployed site remains static. There is no request-time SSR server or Netlify Function involved in rendering marketing pages.
- `src/entry-server.tsx` is the server render entry. It should stay small and avoid browser-only APIs.
- `src/App.tsx` accepts an optional `pathname` so pre-rendering can choose a route without reading `window.location`.
- `src/main.tsx` hydrates existing pre-rendered markup when `#root` already has children, and falls back to normal client rendering when it does not.
- `src/seo.ts` is the source of truth for public route metadata, structured data, and the route list used by pre-rendering.
- `src/content/` contains shared marketing copy that needs to be reused across UI and SEO surfaces. For example, `src/content/marketingFaqs.ts` feeds both the visible FAQ section and FAQ JSON-LD.
- `scripts/prerender.mjs` injects route-specific metadata and JSON-LD into the final HTML. Do not add SEO-only tags directly to `index.html` when they need to vary by route.

Current pre-rendered routes:

- `/` -> `dist/index.html`
- `/privacy` -> `dist/privacy/index.html`
- `/terms` -> `dist/terms/index.html`

When adding a new indexable public route:

- Add or update the route rendering logic in `src/App.tsx`.
- Add route metadata in `src/seo.ts`.
- Add route-appropriate structured data in `getStructuredData` in `src/seo.ts` when the page represents a real entity, product, FAQ, legal page, article, or other schema.org type.
- Add the route to `marketingRoutePaths` in `src/seo.ts`.
- Add the URL to `public/sitemap.xml`.
- Run `pnpm --filter @solenne/marketing build` and verify the generated HTML contains real page copy, a route-specific `<title>`, description, canonical URL, Open Graph/Twitter tags, and any expected JSON-LD.

When editing landing-page content for SEO:

- Important search-facing copy should be present in the pre-rendered HTML, not only created after a browser event or client-side state change.
- FAQ content must remain crawlable. Use native `<details>` and `<summary>` markup, or another semantic pattern that renders the question and answer into `dist/index.html`.
- Keep FAQ question and answer text in `src/content/marketingFaqs.ts` so the on-page FAQ and `FAQPage` JSON-LD cannot drift apart.
- Keep JSON-LD factual and conservative. Only describe what is visible on the page or clearly true for the product.
- After changing headline, FAQ, pricing, product positioning, or legal copy, run targeted `rg` checks against `apps/marketing/dist` to confirm the built HTML contains the important text.

Useful local SEO verification commands:

- `pnpm --filter @solenne/marketing typecheck`
- `pnpm --filter @solenne/marketing build`
- `rg "Turn school emails" apps/marketing/dist`
- `rg "application/ld\\+json|FAQPage|SoftwareApplication" apps/marketing/dist`
- `rg "<details|<summary" apps/marketing/dist/index.html`
- `rg "<title|description|canonical|og:image|twitter:image" apps/marketing/dist`

Netlify routing notes:

- `netlify.toml` publishes `apps/marketing/dist`.
- The existing SPA fallback rewrite is not forced, so Netlify serves real static files such as `/privacy/index.html` and `/terms/index.html` before falling back to `/index.html`.
- Keep redirects in one place where practical. `public/_redirects` is copied into `dist` and is processed before `netlify.toml`, so avoid duplicate catch-all rewrites unless there is a specific reason.

Static SEO assets live in `public/`:

- `robots.txt`
- `sitemap.xml`
- `og-image.png`

After deployment, validate the public URL with Google Search Console URL Inspection and the Google Rich Results Test. Local `dist` checks prove the build output is SEO-ready; Google tools prove the deployed page is crawlable and parsed as expected.

## When To Read

- Read this file before adding public-site routes, waitlist flows, or shared app config that affects marketing.
- Read this file before moving code between `marketing` and another app.
- Read this file before changing the marketing build command, pre-rendering script, SEO metadata, sitemap, robots file, or Netlify routing behavior.

## When To Update

- Update this file when the role of the marketing app changes.
- Update this file when its runtime conventions, env assumptions, or public/product boundary changes.
- Update this file when major subdirectories are added or removed.
- Update this file when the pre-rendering flow, SEO route conventions, or deploy routing behavior changes.
- Small component or copy edits do not require updating this file unless they change directory-level guidance.
