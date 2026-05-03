# Blog design — open remainders

Items that the 2026-05-04 design pass left for later. Each one was deferred either because it needs a content/UX decision or because it's a non-trivial feature, not because it's blocked.

## 1. Cover images / topic illustrations

Biggest remaining design lever. The index and article header are still all-text, which makes them feel anonymous and visually flat compared to the rest of the marketing site.

**Needs**
- A `coverImage` (and optional `coverImageAlt`) field on `BlogPost` in `types.ts`.
- Source/generate art for each existing post. Decide: photographic, illustrated, or geometric/abstract — whichever best matches the brand.
- Render slot on `BlogIndexPage` (featured post + cards) and at the top of `BlogArticleLayout` header.
- SSR considerations: use `<img loading="lazy">` for non-featured cards, eager for the featured + article hero. Provide width/height to avoid CLS.

## 2. Author byline

Posts currently render with no human attribution, which makes them read as AI-generated even when they aren't.

**Needs**
- A decision: is every post by you, or do you want per-post authors?
- Author identity: name + optional avatar + optional one-line bio.
- If per-post: add an `author` field to `BlogPost` (and an `authors.ts` registry to avoid duplicating the bio across posts).
- Render in the article header below the title/summary, and (optionally) compact next to the date on index cards.

## 3. Tag filtering / category pages

Tags currently render as muted text — they look interactive (sage chip on first tag) but aren't.

**Needs — pick one**
- Inline filter on `/blog`: clicking a tag filters the visible list.
- Dedicated `/blog/tag/{slug}` routes (better SEO, more work — each needs prerendering and a sitemap entry).

If we go the route-based way: update `App.tsx`, `sitemap.xml`, and `scripts/prerender.mjs` to enumerate the tag slugs.

## 4. Search + pagination

Not needed yet (~6 posts). Add when the index gets long enough that scanning becomes annoying — somewhere around 12–15 posts.

**Needs**
- Pagination: just slice the array on the index, no backend.
- Search: client-side fuzzy search over title + summary + tags is fine at this scale (e.g. fuse.js or a hand-rolled scorer). Don't over-engineer.

## 5. RSS feed

**Needs**
- New step in `scripts/prerender.mjs` that emits `dist/blog/rss.xml` from `blogPosts`.
- Footer + `<head>` link tag.
- Decision: include full content or summary only.

## 6. Scroll-spy / active TOC highlight

The sidebar TOC is anchor-only right now. An active-section highlight as the reader scrolls would meaningfully improve orientation in long posts.

**Needs**
- Small client component (TOC stays SSR-safe; add a `useEffect` that wires up `IntersectionObserver` on the section IDs).
- Style: bold + sage-dark for the active entry, espresso-50 for the rest.
- Edge cases to think about: which section "wins" when two are visible, behavior at the very top/bottom of the page, behavior when the user clicks a TOC link (lock the active state briefly to avoid flicker as the page scrolls).

## 7. Share / copy-link

A "Copy link" button in the article header (and optionally Twitter/LinkedIn share) signals the post is intended to be shared and gives the reader a one-click affordance.

**Needs**
- Clipboard API + "Copied" feedback state (~2s timeout).
- Placement: end of the header meta row, or a small floating toolbar that appears when the article body is in view.
- If we add social share: just `mailto:` + `https://twitter.com/intent/tweet` + LinkedIn share URLs, no SDKs.

---

## Done in the 2026-05-04 pass (for reference)

- Header / body horizontal alignment fixed (header uses the same grid as the body).
- Sidebar TOC replaces the old "Keep reading" + "More articles" stack; `internalLinks` kept as a secondary list under the TOC.
- `← Blog` back link uses `ArrowLeft` from lucide.
- FAQ open-state tints (`bg-oat-light/40` + `border-stone`).
- BlogCTA reground to oat-light + sage button so it stops competing with the nav's "Get started free" button.
- Paragraph leading 1.8 → 1.7.
- End-of-article module headings ("Keep building the system", "Questions parents ask") demoted to `text-lg md:text-xl` so article H2s remain primary.
- ArticleChecklist circle bumped to `h-5 w-5`, check icon to size 12.
- Index container widened `max-w-2xl` → `max-w-3xl`.
- Featured (latest) post treatment on the index: "Latest" eyebrow, larger title, more breathing room.
- Dropped the redundant "Read article" CTA on every index card; replaced with a hover-revealed inline arrow on the title.
- Tag row reads as `[primary tag chip] · secondary tags · date · time` everywhere (index, related cards, article header) instead of `dot · dot · dot · dot`.
- Hover underline on every clickable title (featured card, list cards, related-article cards, sidebar internal links) — affordance is now obvious.
