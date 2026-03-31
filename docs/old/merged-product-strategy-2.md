# Solenne — Merged Product Strategy

## Origin

This document is the result of an adversarial debate between two product plans:

- **Codex Plan** (`codex-product-plan.md`): Action inbox / household operations layer with AI extraction from email
- **Claude Plan** (`claude-product-plan.md`): Mental load visibility / household intelligence with manual capture

A neutral CPO mediated the 5 key disputes and produced this unified strategy.

---

## Dispute Resolutions

| Dispute | Winner | Ruling |
|---------|--------|--------|
| **MVP mechanism** | Claude (with concession) | Manual logging first. AI extraction unlocks in Phase 2 after trust is earned (~15 tasks, 2+ weeks active). You don't ask users to trust AI on first contact. |
| **Launch segment** | Codex | School-age families (kids 5-12). Concrete, high-frequency admin pain = higher retention signal. Couples without kids lack a weekly forcing function. |
| **Product framing** | Split | Claude wins acquisition ("Finally see who's carrying the household"). Codex wins architecture (operational depth under the hood). External brand is emotional; internal product is utilitarian. |
| **Partner experience** | Claude (non-negotiable) | Two-player product = user #2 is existential. Partner gets a dedicated first-run experience, not the same onboarding as user #1. |
| **MVP scope** | Claude | 5 features, zero AI. A 10-feature AI-dependent MVP is a bet that everything works on launch day. Ship fewer things that work perfectly. |

---

## Strategic Positioning

### Category

Solenne is a household coordination product that makes invisible labor visible and shareable.

### External Positioning

"Finally see who's carrying the household."

Not a calendar. Not a to-do app. Not a project management tool. Solenne makes invisible household labor visible and turns it into shared, owned work.

### Internal Architecture

An operations layer that will evolve into an automated intake-to-action engine. The emotional framing gets people in the door. The operational depth keeps them.

---

## Target Segment

### Launch Segment

Dual-income households with at least one child aged 5-12 currently in school.

Primary user is the "default operator" — the parent who holds most of the household admin in their head.

### Why This Segment

- Frequent school and activity communication
- Recurring deadlines, forms, pickups, fees, and bring lists
- High schedule volatility
- High invisible labor burden
- Clear value when updates get missed or tasks fall through

### Early Expansion (Phase 2+)

- Couples with young kids (0-5)
- Daycare and preschool households
- Sports-heavy households
- ADHD or high-overhead households

### Later Expansion

- Dual-income couples without kids
- Multi-caregiver families
- Blended and multi-home households

---

## Core Product Principles

- Trust before automation depth
- Visibility before ownership assignment
- Shared clarity before feature breadth
- The product must reduce load from day one, not add to it
- Partner experience is a first-class design problem, not an afterthought
- Source traceability on every AI-generated item (Phase 2+)
- Expand source coverage before lifestyle breadth

---

## Unified MVP Spec: Solenne v1.0

### What's IN (5 features)

| # | Feature | Description |
|---|---------|-------------|
| 1 | **Quick-log task entry** | Log a household task in under 5 seconds. Predefined categories (school, medical, meals, logistics, finance). Free-text with smart defaults. |
| 2 | **Household dashboard** | A shared view showing all logged tasks, who logged them, and when. Simple visual breakdown by person and category. This is the visibility moment. |
| 3 | **Partner invite + partner-specific onboarding** | User #1 sends an invite. User #2 gets a tailored first screen showing a summary of what has been tracked and a clear prompt to start contributing. Not the same flow as User #1. |
| 4 | **Weekly summary** | An automatic end-of-week digest (push notification + in-app) showing total tasks logged, split by person, top categories. No editorializing. Just the data. |
| 5 | **Nudge to partner** | User #1 can send a specific task to User #2 with one tap ("Can you handle this?"). Not a nag. A clear, single-action request with accept/decline. |

### What's OUT of the MVP

- AI email extraction (Phase 2, unlocked after trust is earned)
- Calendar sync or calendar view
- Recurring task automation
- Any scoring or fairness index (too inflammatory for v1)
- Multi-household support
- Child profiles or child-facing features
- Integration with any third-party tools
- Natural language processing on task entries
- Household knowledge base (deferred)
- Gamification of any kind

### Success Metrics for MVP

- **Activation:** Both partners log at least 1 task within 7 days of signup
- **Retention:** User #1 returns 3+ times per week at Week 4
- **Partner engagement:** User #2 opens the app at least 2x per week at Week 4
- **Core loop proof:** 60% of weekly summaries are viewed by both partners

---

## Phase 2: Earn the Right to Automate

### Unlock Criteria

AI extraction surfaces only when a user has:

1. Logged 15+ tasks manually
2. Been active for 14+ days
3. Has a connected partner

At that point, surface: "Want Solenne to find tasks automatically from your email?"

### Phase 2 Capabilities

- Email forwarding address (from Codex plan)
- AI event and action-item extraction
- Source traceability — every extracted item links back to the original email
- Change detection — when follow-up emails modify previously extracted information, the shared state updates automatically
- Owner assignment with "handoff" framing (not algorithmic assignment)
- Recurring task suggestions based on logged patterns
- Founder pricing (~$4.99-9.99/mo)

### Phase 2 Success Criteria

- Extracted items accepted and lightly edited outweigh dismissed ones
- Users report lower manual triage effort
- Users report fewer missed tasks or updates
- Partner involvement increases meaningfully after email connection

---

## Phase 3: Intelligence Layer

### New Capabilities

- Gmail connection (beyond forwarding)
- AI assistant — natural language queries against household state
- Proactive nudges based on patterns and calendar context
- Calendar overlay (read-only integration with Google/Apple Calendar)
- Better threading and change detection
- Notification center
- Search

### Success Criteria

- AI assistant used weekly by 60%+ of active users
- Time saved per week (self-reported)
- Four-week and eight-week retained households
- Conversion to paid

---

## Phase 4: Expand Coordination Network

### New Capabilities

- Caregiver roles with scoped visibility (grandparents, nannies, sitters)
- Child profiles
- Outlook connection
- Screenshot and PDF upload
- More robust source conflict handling
- Repeat-until-complete reminders

### New Segments

- Daycare and preschool households
- Sports-heavy households
- ADHD/high-overhead households
- Multi-caregiver families

---

## Phase 5: Recurring Operations

### New Capabilities

- Recurring household responsibilities
- Recurring reminders tied to ownership
- Household workload visibility
- Simplified setup path for couples or shared-home households

### Strategic Expansion

The same engine now supports:

- Inbound family admin
- Recurring household responsibilities
- Shared-home coordination for non-child households

---

## Phase 6: Complex Households and Proactive Support

### New Capabilities

- Multi-home support
- Advanced permissions
- Pickup and handoff planning
- Coverage-gap detection
- Proactive conflict warnings
- Preparation suggestions for upcoming commitments
- Ownership rebalancing suggestions

### Product Constraint

The product must remain reviewable and traceable. It should not become an opaque autonomous agent.

---

## Monetization Strategy

| Phase | Model | Rationale |
|-------|-------|-----------|
| **MVP (v1)** | **Free** | Maximize adoption. Prove the concept. Build the habit loop. |
| **Phase 2** | **Free core + Solenne Plus ($4.99-9.99/mo)** | Plus unlocks AI extraction, email connection, advanced insights. Free tier remains genuinely useful. |
| **Phase 3** | **Tiered: Free / Plus / Premium ($9.99-14.99/mo)** | Premium unlocks AI assistant, proactive nudges, calendar integration. |
| **Phase 4+** | **Household plans ($14.99/mo)** | Extended family access, caregiver mode, multi-source intake. Price per household, not per user. |

**Critical rule:** The free tier must always be useful enough that a couple can see value without paying. The moment free feels crippled, trust is broken.

---

## Key Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| Manual logging fatigue in Phase 1 | Phase 2 automates intake once trust is earned. Keep logging ultra-fast (<5 sec). |
| AI extraction breaks trust in Phase 2 | Source traceability on every item. Easy correction. Confidence thresholds with human review for ambiguous items. |
| Partner never engages | Dedicated partner onboarding. No empty state for user #2. Product useful solo but clearly better shared. |
| Weekly summary feels like a scoreboard | Frame as "what we accomplished together." No percentages, no blame language. Categories, not comparisons. |
| School-age seasonality (summer drop-off) | By summer, Phase 2 email extraction should be live, creating value beyond school admin. Summer activities and camps provide continued coordination needs. |
| Competitors copy the mental load framing | Execution speed and the AI extraction moat (Phase 2+) are the defense. The framing is the hook; the engine is the moat. |

---

## The Synthesis in One Line

The Codex plan provides the engine (intake, extraction, ownership, change detection). The Claude plan provides the soul (emotional wedge, partner obsession, trust-first sequencing). The best product earns trust with simplicity, then layers in automation.
