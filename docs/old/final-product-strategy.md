# Solenne — Final Product Strategy

## Origin

This document consolidates two prior strategy drafts (`merged-product-strategy.md`, `merged-product-strategy-2.md`) and an interview-based review of their key divergences. Each strategic decision was made explicitly. Items not yet decided are flagged with options.

---

## Product Thesis

Solenne is a shared household operations product with a clear, emotionally legible promise:

> Give both people in a household a shared, current plan — so neither person is left carrying the household alone.

The product gap is intake-to-ownership, not storage. The emotional pain is invisible labor and fragmented coordination. The product must solve both: derive shared action from real household communication, and make that action visible and owned.

---

## Category

Solenne is a household operations layer.

It is not primarily:

- a family calendar
- a shared checklist app
- a family social network
- a household chore game
- a generic AI assistant

### Category Statement

Solenne is the shared household action layer that turns household communication into a current plan with clear ownership.

---

## Why This Product Should Exist

Most household products fail for one of two reasons:

1. They focus on surface tools (calendars, chores, lists) without reducing the cognitive labor underneath.
2. They ask the overloaded household operator to set up and maintain yet another system.

The strongest opportunity is to solve both problems together:

- reduce mental load by making work visible and shared
- reduce maintenance burden by deriving work from real household communication
- improve follow-through by assigning ownership and tracking change over time

---

## Core Insight

The pain is not just that households are disorganized.

The pain is that:

- important family information arrives in messy, fragmented formats
- one person becomes the default interpreter and router
- ownership is implicit rather than explicit
- plans drift as new updates arrive
- the labor to keep the household running stays invisible unless something breaks

The product has to make shared clarity effortless — not by exposing who is doing less, but by giving both people the same current picture.

---

## Target Segment

### Launch Segment

Dual-income households with at least one child aged 5–12 currently in school.

The primary user is the default operator — the parent who holds most of the household admin in their head.

### Why This Segment

- High-frequency, concrete inbound admin: forms, pickups, fees, bring lists, activity signups
- Recurring deadlines with real consequences when missed
- High schedule volatility — updates arrive constantly
- Both adults need the same information; only one typically has it
- Clear, measurable value when something gets missed or falls through

### Early Expansion

- Couples with young kids (0–5)
- Daycare and preschool households
- Sports-heavy households
- ADHD or high-overhead households

### Later Expansion

- Dual-income couples without kids
- Multi-caregiver families (grandparents, nannies, sitters)
- Blended and multi-home households
- Elder-care coordination

---

## Positioning

### Primary Positioning

One shared plan. No more "did you see that email?"

### Framing Principles

- Lead with shared clarity and relief, not with imbalance or invisible labor as an accusation
- The product is collaborative, not a scoreboard
- Do not position Solenne as a tool to catch the partner slacking
- The promise is: both people know what is happening, without one person having to hold it all

### Secondary Explanations

- The app that turns family email into a shared household plan
- A household action inbox, not another family calendar
- Forward it. Solenne handles the rest.

### What to Avoid

- Framing that implies competition between partners ("see who's carrying the household")
- Admin-software language that obscures the emotional relief
- Feature-first positioning before the problem is named

---

## Product Principles

- Capture before planning.
- Action before storage.
- Ownership before abstraction.
- Shared clarity before feature breadth.
- The second user experience matters as much as the first.
- Every important item must be source-linked, editable, and reviewable.
- The product must reduce work in week one, not after a long setup phase.
- Manual logging should not be the primary wedge.
- Trust before deeper automation.

---

## Product Model

The core loop should remain stable across versions:

1. Capture an inbound household message or source
2. Extract the action, event, and change implications
3. Map the work into the household context
4. Assign or confirm ownership
5. Remind and follow up
6. Update shared state as new information arrives
7. Surface the household plan so both people stay current

---

## Core Product Surfaces

### 1. Action Inbox

This is the primary surface and the center of the product.

It answers:

- what is new
- what needs action
- what changed
- who owns what
- what is waiting on someone
- what is complete

### 2. Item Detail

This is the trust surface.

It shows:

- original source (the forwarded email)
- extracted details
- confidence or ambiguity where relevant
- ownership
- reminders
- change history

### 3. Household Pulse

This is the visibility surface.

It makes invisible work visible without turning the product into a scorekeeping system. It exists to create shared awareness of what the household is carrying — not to rank or compare.

> **Open question:** Does the household pulse ship in the free tier or the paid tier?
>
> - Option A (free): Include in MVP free tier. It is a core visibility feature that makes the product feel different from a to-do list. Removing it from free weakens the product promise.
> - Option B (paid): Reserve for the paid tier alongside weekly digest. Keeps the free tier lean and creates a clear upgrade reason.

### 4. Weekly Digest

This is the retention and alignment layer.

It summarizes:

- what the household handled
- what changed
- what is coming up
- where ownership is still unclear

> **Open question:** Does the weekly digest ship in the free tier or the paid tier?
>
> - Option A (free): Include in MVP. It is a key quiet-week retention mechanism — when no new messages arrive, the digest is the reason to open the app. Losing this risks free-tier churn.
> - Option B (paid): Make it the primary paid-tier feature alongside household pulse. Creates strong upgrade incentive for active households.

### 5. Calendar View

This is a secondary output view, not the product identity.

> **Open question:** When does calendar view ship?
>
> - Option A (early): Include as a lightweight secondary view in V1/Phase 2. Reduces friction for users who want to see upcoming items in date order.
> - Option B (deferred): Phase 3 or later. Avoids building toward a calendar product identity before the inbox is proven.

---

## MVP

### MVP Goal

Prove that households trust the core loop and feel real relief from it.

### MVP Promise

Forward one family email and Solenne turns it into a shared, current plan with clear ownership.

### MVP Scope

- one intake source: forwarded email
- one household
- one default operator
- one partner or co-parent
- one shared inbox

### Included MVP Capabilities

- household forwarding address
- AI extraction of actions, events, and change notices
- source-linked item detail
- owner assignment
- shared inbox with sections: new, due soon, waiting on, done
- frictionless partner invite — same onboarding as user #1, no empty state for second user

> **Open question:** Do reminders and due dates ship in the MVP free tier?
>
> - Option A (free): Include. Reminders are load-bearing for the core loop — without them, items get logged and forgotten. Removing reminders from free undermines the "reduce missed tasks" promise.
> - Option B (paid): Defer to paid tier. The inbox itself surfaces what is due. Reminders are an enhancement, not the minimum.

### Deliberately Excluded From MVP

- Gmail or Outlook full sync
- Recurring task automation
- Scoring or fairness index of any kind
- Multi-household support
- Child profiles or child-facing features
- Calendar view
- Gamification
- Natural language task entry as the primary model
- Family chat

---

## What Makes The MVP Work

The MVP must satisfy four things at once:

1. It must solve a real operational problem immediately.
2. It must feel useful to both adults, not just the operator.
3. It must not feel like a scoreboard or blame surface.
4. It must require less maintenance than the status quo.

If any one of these fails, the product will not hold.

---

## Partner Experience

Both users receive the same onboarding flow and land in the shared inbox.

The shared inbox carries the weight of the second-user first impression: it must not be empty. The inbox should have state from the moment the partner opens the app — items already captured and assigned from the operator's forwarded emails.

The partner does not go through a separate first-run experience. The inbox is the product. Getting both users into the same shared view quickly is the priority.

---

## Monetization

### Model

Free tier with feature-gated paid tier. AI extraction is free. Paid tier unlocks features that make the core loop more powerful and persistent.

### Free Tier

- 2 users per household
- AI extraction from forwarded email
- Basic shared inbox
- Item detail with source traceability
- Owner assignment

### Paid Tier — $7.99/month per household

- Reminders and due dates
- Household pulse
- Weekly digest
- Change detection
- Full item history

> **Note:** Whether reminders ship free or paid has real implications for MVP retention. See open question in MVP section above.

### Principles

- The free tier must be genuinely useful — not a teaser
- AI extraction must not be paywalled; it is the product's core mechanism
- The paid tier deepens the product for households already relying on it
- Do not repeat Cozi-style paywall mistakes that break goodwill

### Future Tiers

As the product expands into multi-caregiver households, richer automation, and more complex coordination, a premium household plan is appropriate. Pricing and scope TBD at Phase 4+.

---

## Roadmap

> **Open question:** Should phases have explicit unlock criteria (e.g. measurable thresholds before a phase ships), or should phases be milestone-based and looser?
>
> - Option A (explicit thresholds): Phase 2 only ships when e.g. 60% of weekly summaries are viewed, both partners are active at Week 4, etc. Creates discipline. Risks slowing the roadmap if metrics underperform for reasons unrelated to product-market fit.
> - Option B (milestone-based): Phases advance based on qualitative confidence and team judgment. More flexible. Requires strong founder conviction about what "good" looks like.

### Phase 1: MVP

**Objective:** Prove the forwarded-email-to-owned-action loop. Validate that both users find the shared inbox useful from day one.

**Success Metrics:**
- Forwarded emails per active household per week
- Extracted items accepted vs. dismissed
- Both partners active in same week at Week 4
- Repeat use after first successful forward

### Phase 2: Deepen Trust

**Objective:** Deepen trust and convenience without broadening into generic family organizer features.

**Likely additions:**
- Gmail connection (beyond forwarding)
- Better change detection and threading
- Search and archive
- Improved notifications
- Stronger ambiguity review flow

### Phase 3: Intelligence Layer

**Objective:** Layer in proactive and contextual assistance for households that have established the habit.

**Likely additions:**
- AI assistant — natural language queries against household state
- Proactive nudges based on patterns and calendar context
- Calendar overlay (read-only integration with Google/Apple Calendar)
- Outlook connection

**Success Criteria:**
- Time saved per week (self-reported)
- Four-week and eight-week retained households
- Conversion to paid

### Phase 4: Expand Coordination Network

**Objective:** Support more complex household structures.

**Likely additions:**
- Caregiver roles with scoped visibility (grandparents, nannies, sitters)
- Child profiles
- Screenshot and PDF input
- Repeat-until-complete reminders
- More robust source conflict handling

**New Segments:**
- Daycare and preschool households
- Sports-heavy households
- ADHD and high-overhead households
- Multi-caregiver families

### Phase 5: Recurring Operations

**Objective:** Support recurring household responsibilities once the trust layer is strong.

**Likely additions:**
- Recurring responsibilities
- Recurring reminders tied to ownership
- Household workload visibility
- Handoff flows
- Templates for common household operations moments

### Phase 6: Complex Households

**Objective:** Expand into multi-home and more complex coordination networks without becoming opaque or bloated.

**Likely additions:**
- Multi-home support
- Advanced permissions
- Coverage-gap detection
- Proactive conflict warnings
- Preparation suggestions for upcoming commitments
- Ownership rebalancing suggestions

**Constraint:** The product must remain reviewable and traceable. It should not become an opaque autonomous agent.

---

## Key Risks

### 1. Trust Failure on Extraction

If AI extraction is wrong too often, the product becomes extra work rather than less.

**Response:** Make all outputs editable, traceable, and easy to review. Every extracted item links back to the original email. Prefer reliability over breadth early. Show confidence signals for ambiguous extractions and surface them for human review before surfacing to the shared inbox.

### 2. Scoreboard Perception

If the shared inbox or household pulse reads as a fairness tracker, the second user will disengage.

**Response:** Frame all visibility as shared awareness, not comparison. No percentages, no blame language. Categories, not person-vs-person rankings. Weekly digest language must be "what we handled together," not "who did what."

### 3. Weak Two-User Adoption

If the second user opens the app and sees nothing relevant, or feels managed rather than included, the product breaks.

**Response:** The inbox must have state when the partner arrives. Item detail and owner assignment must feel like shared context, not task delegation.

### 4. Quiet-Week Retention

If value only appears when fresh messages arrive, engagement will flatten during low-volume periods.

**Response:** Household pulse and weekly digest are the quiet-week habit layer. This is a key reason to consider including at least the weekly digest in the free tier.

### 5. School-Year Seasonality

School-age families are the launch segment, which creates a summer drop-off risk.

**Response:** By summer, Phase 2 email extraction and Gmail connection should be live, creating value beyond school admin. Summer activities and camps provide continued coordination needs. Monitor summer cohort closely.

### 6. Competitors Copy the Framing

Mental load and invisible labor are increasingly visible in public discourse. The framing alone is not a moat.

**Response:** Execution speed and the AI extraction engine (Phase 2+) are the defense. The framing is the acquisition hook; the operational engine is the retention moat.

---

## Success Metrics

### MVP Metrics

- Forwarded messages per active household per week
- Extracted items accepted vs. dismissed
- Weekly active households
- Repeat use after first successful forward
- Partner invite acceptance rate
- Households with both users active in the same week at Week 4

### Product Health Metrics

- Users report reduced manual triage effort
- Users report fewer missed tasks or updates
- Users report that both people know what is happening
- Second user engages with the inbox without prompting from user #1

---

## Open Questions Summary

| # | Question | Options |
|---|----------|---------|
| 1 | Does household pulse ship free or paid? | Free (core visibility promise) vs. Paid (upgrade incentive) |
| 2 | Does weekly digest ship free or paid? | Free (retention mechanism) vs. Paid (primary paid feature) |
| 3 | Do reminders ship free or paid? | Free (load-bearing for core loop) vs. Paid (inbox surfaces due items) |
| 4 | When does calendar view ship? | Phase 2 (lightweight secondary view) vs. Phase 3+ (deferred) |
| 5 | Explicit phase unlock criteria or milestone-based phasing? | Thresholds (disciplined) vs. judgment-based (flexible) |
