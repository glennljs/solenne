# Solenne — Product & Feature Plan (MVP → v5)

## Context

The shared household management space is crowded but poorly served. Dozens of apps exist (Cozi, OurHome, FamCal, Maple, Hearth Display, Persist, DuoDo, Tidied), yet none have achieved dominant adoption. The core reason: **most household apps fail because they treat symptoms (chores, calendars) rather than the disease (the mental load — the invisible cognitive labor of anticipating, planning, tracking, and delegating everything that keeps a household running).**

Key research findings that shape this plan:

- **The mental load is the real problem.** Academic research (Harvard, PMC, MIT) consistently shows that cognitive household labor — remembering, anticipating, planning, delegating — falls disproportionately on one partner (typically women). This is the #1 source of household resentment, not the physical chores themselves.
- **Chore apps don't work.** MIT Technology Review (2022): "Chore apps were meant to make mothers' lives easier. They often don't." Why? Because they add MORE cognitive labor (setup, maintenance, nagging) to the person already overwhelmed.
- **The two-user adoption problem kills most apps.** Family apps require both partners to actively use them. Most fail here — one person downloads it, sets it up, and the other never engages. The app becomes another thing the "household manager" maintains alone.
- **Cozi's fumble created an opening.** Cozi (20M+ users) alienated its base in 2024 by paywalling the calendar behind a 30-day limit. Trustpilot dropped to 2.1 stars. Users are actively seeking alternatives.
- **The couples app category grew 312% since 2022**, but most apps are either relationship/intimacy focused (Paired, Between) or narrowly financial (Honeydue). The household operations gap between "dating app" and "family with 3 kids app" is underserved.
- **AI is emerging but undifferentiated.** Several apps (Ohai.ai, eeva, FamilyMind) are trying AI-powered household management, but none have nailed it yet. Most are just wrappers around generic AI.
- **Subscription fatigue is real.** Households already juggle 10+ subscriptions. The bar for "worth paying monthly" is high. The app needs to prove concrete, visible value before asking for money.

---

## Hard Truths & Strategic Critique

Before the roadmap, some uncomfortable realities:

1. **"All-in-one household OS" is a trap for MVPs.** Every failed family app tried to be everything at once. The successful path is: nail ONE wedge use case → expand from there. Notion didn't start as a wiki+database+docs platform — it started as a note-taking tool.

2. **You cannot solve a relationship problem with software alone.** The mental load is fundamentally a relationship equity issue. The app must facilitate behavior change, not just digitize task lists. This means the product must be designed around behavioral science, not feature checklists.

3. **The person who downloads the app is NOT your retention problem — their partner is.** Product design must make the SECOND user's experience frictionless and immediately valuable, not just the first user's setup experience.

4. **Gamification of chores backfires with adults.** Points and streaks work for kids. For adult couples, it can feel patronizing or turn the household into a scoreboard that breeds competition instead of partnership.

5. **The "household manager" persona is your buyer, but they're also the most likely to churn** — because they're exhausted by yet another system to maintain. The app must REDUCE their load from day one, not add to it.

---

## Target Segments (in priority order)

| Segment | Why | Size |
|---------|-----|------|
| **Dual-income couples (no kids or pre-kids)** | Least complex needs, most tech-savvy, forming habits that stick. Underserved — most apps target "families with kids." | Large & growing |
| **Couples with young kids (0-5)** | Peak mental load. Desperate for solutions. Highest willingness to pay. | Core market |
| **Couples with school-age kids** | Most scheduling complexity. Multiple calendars, activities, logistics. | Large |
| **Roommates / shared housing** | Simpler needs (expenses + chores). Good for viral growth. Lower LTV. | Secondary |
| **Multi-generational households** | Complex coordination needs. Underserved. Harder to build for. | Future |

**Initial focus: Dual-income couples AND couples with young kids (simultaneously)**
- Couples without kids are forming household habits early — capture them before patterns calcify
- Couples with young kids have the highest pain and willingness to pay
- Both segments are digitally literate and the mental load conversation resonates strongly with both
- The product must serve both from day one — design the MVP flexible enough for a 2-person household and a 2-adults-plus-kids household

---

## The Wedge: "Household Intelligence" — Not Another Task List

**Core thesis:** Solenne's differentiation is NOT features. It's the frame. Instead of "here's a shared to-do list," Solenne's wedge is: **"See what's actually happening in your household — and share the invisible work."**

The MVP wedge is **visibility into the mental load** — making the invisible visible. This is emotionally compelling (it validates the overwhelmed partner), practically useful (it creates shared awareness), and behaviorally powerful (visibility drives behavior change without nagging).

---

## Roadmap

### MVP (v1) — "Make the Invisible Visible"
**Theme: Shared household awareness**
**Target: Dual-income couples AND couples with young kids**
**Timeline: Build to validate, not to scale**

**Core features:**
1. **Household Pulse** — A simple daily/weekly view showing who did what across the household. Not a chore chart — a visibility layer. Each partner logs what they handled (quick-add: tapped the plumber, booked the vet, researched daycare, bought groceries, paid the bill, cleaned the kitchen). The emphasis is on ALL types of work — physical chores, cognitive labor, emotional labor, life admin.

2. **Quick Capture** — Ultra-low-friction logging. Think: one tap + voice or text. "Scheduled dentist for Tuesday." "Changed the HVAC filter." "Researched summer camps for 2 hours." The goal is to capture the invisible work that normally goes unnoticed. Should feel like texting, not filling out a form.

3. **The Weekly Recap** — An automated summary showing the distribution of household work for the week. Not a scorecard — framed as "here's what we accomplished together" with a gentle breakdown of categories (physical tasks, planning/research, appointments, finances, emotional labor). This is the viral/share moment.

4. **Partner Invite (Frictionless)** — Simple in-app invite flow (link or QR code). The second user downloads the app and joins the household in under 60 seconds. The first session for the invited partner must immediately show value — they see what's already been logged and can start contributing instantly. No empty state for user #2.

5. **Household Knowledge Base (v1)** — A simple, searchable place for "where is the ___?" information. WiFi password, pediatrician's number, insurance policy #, when the lease expires, which plumber we used last time. The "bus factor" problem — if one partner gets sick, the other should be able to find everything.

**What's deliberately NOT in MVP:**
- Shared calendar (Google Calendar exists, don't compete)
- Grocery/shopping lists (too many good free options)
- Bill splitting (Splitwise exists)
- Chore scheduling/assignment (this is what adds mental load)
- Gamification of any kind

**Key metrics:**
- Partner invite acceptance rate (>50% target)
- Weekly active household rate (both users active in same week)
- Retention at 4 weeks (>40%)

---

### v2 — "From Awareness to Action"
**Theme: Gentle automation of recurring household operations**

**New features:**
1. **Smart Recurring Tasks** — Based on what users have been logging, Solenne suggests recurring patterns. "You've changed the HVAC filter every 3 months. Want me to remind you?" "Groceries happen every Sunday — want to make it a shared reminder?" The system learns from behavior, not upfront configuration.

2. **Handoff Requests** — Instead of assigning chores (which feels like nagging), introduce "handoff" — a way to ask your partner to take ownership of something. "Can you own the dog's vet appointments?" with context on what it involves. The framing matters: it's delegation with context, not a chore assignment.

3. **Life Admin Tracker** — Expand the knowledge base into active tracking: when subscriptions renew, when insurance is up for review, car service intervals, warranty expiration dates. Proactive reminders when something needs attention.

4. **Decision Log** — A place to record household decisions and the reasoning behind them. "We chose X daycare because of Y." "We're switching to Z insurance in March." Solves the "wait, why did we decide that?" problem.

5. **Household Insights (Monthly)** — Deeper analytics on how the household operates. Trends over time. Category breakdowns. Framed constructively: "Your household handled 47 tasks this month, up from 38. Planning tasks are now shared 60/40, up from 80/20."

**Key metrics:**
- Feature adoption rates for handoffs and recurring tasks
- Reduction in "solo" task logging (→ more shared)
- Monthly retention >35%

---

### v3 — "The Household Brain"
**Theme: AI-powered household intelligence**

**New features:**
1. **AI Household Assistant** — Natural language interface. "When did we last service the furnace?" "What's coming up this week that needs attention?" "Remind me to call the insurance company on Monday." Pulls from everything logged in the app.

2. **Proactive Nudges** — AI-generated suggestions based on household patterns and calendar. "It's been 6 months since a dentist visit." "Your car registration expires in 3 weeks." "Last year you started planning the holiday trip in September." Not robotic — contextual and useful.

3. **Shared Calendar Integration (Read-Only)** — Don't build a calendar. Instead, pull from Google/Apple Calendar and OVERLAY household context. Show the family's week with household tasks layered on top. "Tuesday is packed — maybe push the grocery run to Wednesday?"

4. **Templates & Onboarding Packs** — Pre-built household templates for common life events: moving to a new home, having a baby, starting school, holiday planning. Reduces setup friction for new users and provides immediate value.

5. **Household Routines** — Morning/evening/weekend routines that both partners can see and contribute to. Not rigid schedules — flexible frameworks. "Morning routine: someone needs to pack lunches, someone needs to walk the dog, someone needs to prep daycare bag."

**Key metrics:**
- AI assistant usage frequency
- Time saved per week (self-reported)
- NPS score >50

---

### v4 — "Household Network"
**Theme: Expand beyond the couple**

**New features:**
1. **Extended Family Access** — Grandparents, babysitters, nannies get limited access. They can see relevant schedules, emergency info, and kid-specific details. Solves the "I need to text the babysitter 15 things every time" problem.

2. **Caregiver Mode** — For aging parents coordination. Multiple siblings can coordinate care responsibilities, medical appointments, and check-ins for elderly parents. (Multi-generational household support.)

3. **Household-to-Household Coordination** — Playdates, carpools, shared activities between families. Lightweight coordination with trusted contacts without needing a group chat.

4. **Service Provider Integration** — Connect with local service providers (plumber, electrician, cleaner). Book, track, and review — with household context. "Our regular plumber is [name], last visit was [date], for [issue]."

5. **Financial Household View** — NOT budgeting (don't compete with Mint/YNAB). Instead: household financial awareness. Shared subscriptions, upcoming big expenses, savings goals context. "We're spending $847/month on subscriptions. Here's what auto-renews this month."

**Key metrics:**
- Households with extended members added
- Cross-household connections created
- Revenue per household (expansion revenue)

---

### v5 — "Household OS"
**Theme: The platform**

**New features:**
1. **API & Integrations Platform** — Connect to smart home devices, grocery delivery, meal planning services, school portals, medical portals. Solenne becomes the connective tissue between all household systems.

2. **Community & Shared Knowledge** — Anonymous household benchmarks. "Households like yours typically spend X on Y." Shared templates, tips, and frameworks from the community.

3. **Household Transitions** — Major life event support with guided workflows: moving, divorce/separation (fair division tools), new baby, kids leaving home, combining households. These are high-stress, high-value moments.

4. **Family Legacy & Memory** — Long-term household record. Photo integration for milestones logged in the app. A timeline of your household's story — not just operations, but memories tied to the practical moments.

5. **Premium Concierge** — AI + human support for high-complexity household tasks. Research schools, find contractors, plan events. Premium tier for households willing to pay for done-for-you service.

**Key metrics:**
- Platform API adoption
- Premium concierge conversion
- Household lifetime value

---

## Monetization Strategy

| Phase | Model | Rationale |
|-------|-------|-----------|
| **MVP (v1)** | **Free** | Maximize adoption. Prove the concept. Build the habit loop. |
| **v2** | **Free core + optional "Solenne Plus" ($4.99/mo)** | Plus unlocks: life admin tracker, advanced insights, unlimited decision log history. Free tier remains genuinely useful. |
| **v3** | **Tiered: Free / Plus / Premium ($9.99/mo)** | Premium unlocks: AI assistant, proactive nudges, calendar integration. AI costs justify the tier. |
| **v4** | **Household plans ($14.99/mo)** | Extended family access, caregiver mode, cross-household features. Price per household, not per user. |
| **v5** | **Platform + Concierge ($29.99/mo for concierge)** | Service provider marketplace (commission), premium concierge tier, API partnerships. |

**Critical rule: The free tier must always be useful enough that a couple can see value without paying.** The moment free feels crippled (a la Cozi), trust is broken.

---

## Key Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Partner never engages (two-user problem) | Frictionless invite flow; no empty state for user #2; app is useful solo too (personal household brain) |
| "Yet another app" fatigue | Wedge is emotional (visibility into invisible work), not functional (another to-do list) |
| Retention drops after novelty wears off | Weekly recap becomes the habit anchor; AI nudges sustain engagement in v3 |
| Users feel judged by the distribution data | Frame everything as "we" not "you vs. them"; no blame, only visibility |
| Privacy concerns with household data | Household data stays between members; no selling data; clear privacy policy; local-first where possible |
| Competitors copy the mental load framing | Persist and Mental Marbles already exist in this space — execution speed and UX quality are the moat, not the idea |

---

## Competitive Positioning

| App | What they do | Where Solenne differs |
|-----|-------------|----------------------|
| **Cozi** | Shared calendar + lists | Cozi is a utility. Solenne is about household equity and awareness. Cozi's paywall backlash is an opening. |
| **Maple** | All-in-one family organizer | Maple tries to be everything. Solenne starts narrow (mental load visibility) and expands. |
| **Persist** | Household OS focused on mental load | Closest competitor. Solenne differentiates with AI intelligence layer and frictionless partner onboarding. |
| **OurHome** | Chore charts + rewards | Kid-focused, gamified. Solenne is for adults, no gamification. |
| **Honeydue** | Couples finance | Finance-only. Solenne is broader household operations. |
| **Paired** | Relationship health | Intimacy/communication focused. Solenne is operational, not emotional. |
| **Hearth Display** | Hardware family hub ($600+) | Hardware lock-in, expensive. Solenne is mobile-first, accessible. |
| **DuoDo / Tidied** | Shared to-do for couples | Feature-thin. Solenne has a deeper vision beyond task lists. |

---

## Success Criteria for Each Phase

- **MVP**: 1,000 active households, >50% partner join rate, validated that visibility drives behavior change
- **v2**: 5,000 active households, measurable shift in task distribution among users, first paying customers
- **v3**: 25,000 active households, AI assistant used weekly by >60% of actives, revenue covers infrastructure
- **v4**: 100,000 active households, expanding into family/caregiver segment, path to profitability clear
- **v5**: Platform ecosystem, sustainable business, category leader in household intelligence
