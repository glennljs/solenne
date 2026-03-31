# Solenne Product Plan

## Product Summary

Solenne should be built as a shared household operations product, not as a smarter family calendar and not as a generic family organizer.

The core promise is:

`Capture messy family communication, convert it into owned actions, and keep the household current as things change.`

The launch wedge is dual-income, school-age families with high school and activity administration load. That is the most urgent and concrete starting point, but the long-term category should remain broader: shared household operations across parents, couples, and caregiver-heavy households.

The product should solve a coordination problem, not a storage problem. Families already have calendars, notes apps, reminders apps, inboxes, and chat threads. What they lack is a reliable intake-to-ownership layer that turns scattered communication into current, shared household state.

## Strategic Positioning

### Category

Solenne is a household operations layer.

It is not primarily:

- a family calendar
- a shared checklist app
- a meal planner
- a family social network
- a chat-based assistant

### Category Statement

Solenne is the shared household action inbox that turns family chaos into a current plan.

### Core Narrative

Before Solenne:

- school emails arrive with important details buried in long text
- coach updates change plans at the last minute
- one partner becomes the default household project manager
- tasks live in one person's head or in fragmented tools
- families manually re-enter the same information into calendars and reminders
- important responsibilities fall through the cracks

After Solenne:

- household communication is captured in one place
- the product extracts the event, action, and change implications
- ownership becomes visible
- reminders fire at the right time
- follow-up updates change the shared state instead of creating more confusion

### Core Product Identity

The main identity is the action inbox.

The calendar is an important output view, but it should not be the main product pitch. If Solenne looks like a calendar product with AI attached, it will collapse into a crowded market and lose its wedge.

## Product Goals

### Primary Goals

- reduce invisible household labor
- reduce missed deadlines, missed updates, and missed handoffs
- reduce manual re-entry of family information across tools
- make ownership explicit across partners and caregivers
- create one current household plan that reflects updates over time
- earn trust through source traceability and easy correction

### Secondary Goals

- improve partner alignment
- reduce default-parent overload
- support higher-overhead households without requiring complex setup
- create a credible paid consumer product with strong retention

### Non-Goals In Early Versions

- replacing all family apps
- becoming the family chat layer
- becoming a budgeting product
- becoming a meal-planning product
- becoming school software
- becoming custody or legal workflow software

## Why This Product Should Exist

The household coordination market is crowded around shared calendars, grocery lists, chores, meals, reminders, and light communication. Most products help families store information and manually share it. They do not solve the highest-friction step, which is turning messy inbound communication into clear, assigned, current household work.

The strongest market opportunity is not "better shared calendar." It is:

- automatic intake from real family communication
- structured action extraction
- ownership assignment
- follow-through tracking
- change-aware household state

This is the product gap Solenne should own.

## Target Segments

### Launch Segment

Dual-income school-age families.

Why this segment first:

- frequent school and activity communication
- recurring deadlines, forms, pickups, fees, and bring lists
- high schedule volatility
- high invisible labor burden
- clear value when updates get missed or tasks fall through

### Early Expansion Segments

- daycare and preschool households
- sports-heavy households
- ADHD or high-overhead households
- multi-caregiver families with grandparents, nannies, or sitters

### Later Expansion Segments

- couples and shared-home households without kids
- blended and multi-home households
- elder-care and care-recipient coordination

### Explicitly Deferred Segments

- heavy custody and legal workflows
- school or institution-facing workflow software
- enterprise or employer benefit products in the initial phases

## User Types

### Default Operator

The primary early adopter. Usually the person carrying most of the invisible household load. This user is highly motivated by relief, clarity, and fewer dropped balls.

### Partner Or Co-Parent

The second important user. This user needs visibility and explicit ownership more than more information.

### Caregiver

A scoped-support user such as grandparent, nanny, sitter, or family helper. This role becomes important once the core family loop is trusted.

### Older Child Or Teen

A limited participant in later versions for responsibility and schedule visibility.

### Care Network Coordinator

A later-stage persona for elder care, multi-home coordination, and more complex family structures.

## Core Product Principles

- Capture before planning.
- Action before information.
- Ownership before visibility.
- Trust before automation depth.
- Shared clarity before feature breadth.
- Source traceability on every meaningful item.
- Product breadth should expand from real coordination pain, not from competitor feature parity.

## Core Product Model

### Objects

- Household
- Member
- Child or dependent
- Source
- Action item
- Event
- Change notice
- Reminder
- Ownership state
- Waiting-on state
- Digest summary

### Shared Logic

Every version of Solenne should reinforce the same loop:

1. capture an inbound message or source
2. extract the event and action implications
3. map the work to the household context
4. assign an owner
5. remind and follow up
6. detect changes when later updates arrive
7. preserve the shared operational state

## Core Product Surfaces

### Action Inbox

This is the primary home screen and the strategic center of the product.

The inbox should answer:

- what is new
- what needs action
- what changed
- who owns what
- what is waiting on someone
- what is complete

### Calendar

This is a secondary view of the household plan. It should make timing visible, but it is not the heart of the product.

### Item Detail

The trust screen. This surface should preserve source context, extracted details, ownership, reminders, and change history.

### Household View

The shared operational overview.

### Person Or Owner View

A role-centered view that answers what a person owns, what they are waiting on, and what changed for them.

### Digest

A lightweight summary layer to keep the household aligned.

### Notifications

A focused urgency and change channel, not a noisy stream.

### Settings And Access

Household structure, member roles, privacy controls, and source management.

## Core User Problems To Solve

### Problem 1: Information Arrives In The Wrong Shape

Family communication arrives as long emails, app alerts, flyers, screenshots, and forwarded fragments. People must manually decode them.

### Problem 2: One Person Becomes The Human Router

In many households, one person reads everything, remembers everything, forwards everything, and is blamed when something gets missed.

### Problem 3: Visibility Alone Does Not Create Follow-Through

Shared calendars and shared notes can expose information, but they do not automatically create ownership or completion.

### Problem 4: Plans Drift As New Updates Arrive

School, sports, and care coordination often change at the last minute. Static entries become stale quickly.

### Problem 5: Existing Tools Add More Work

Many organization tools require people to re-enter or manually maintain information, which weakens adoption and trust.

## Strategic Constraints

- the early product must be narrow enough to earn trust
- every automated output must be easy to verify and correct
- the product should not require a full household workflow overhaul to start delivering value
- partner adoption matters, but the primary value must still land for a default operator even if the partner is slower to adopt
- early versions should favor reliability and clarity over broad automation

## Versioned Roadmap

## Stage 0: Problem Proof And Category Definition

### Objective

Prove that the category framing and launch wedge are right before broadening product scope.

### Key Decisions

- define the category as household operations
- define the launch wedge as school-age household admin relief
- define the primary home as the action inbox
- define the first strong promise as capture-to-owned-action clarity

### What Must Be True To Advance

- target households recognize the pain immediately
- the action-inbox framing resonates more strongly than calendar-first framing
- the trust objections are understandable and addressable
- the product promise feels like relief, not more setup work

## Stage 1: MVP

### Objective

Prove that households will trust the core intake-to-action loop using forwarded email as the initial input.

### Product Promise

Forward a family message once and see the plan line up.

### Scope

- one intake type: forwarded email
- one main household structure
- one default operator
- one partner or co-parent
- one shared action inbox

### Included Capabilities

- household forwarding address
- event extraction
- action-item extraction
- change-notice handling
- source-linked item detail
- owner assignment
- due dates
- reminders
- weekly digest
- sections for new, due soon, changed, waiting on, and done

### Deliberately Excluded

- full Gmail or Outlook sync
- shopping and meal workflows
- family chat
- broad budgeting
- deep caregiver permissions
- large taxonomy of item types

### Success Criteria

- real weekly use from pilot households
- accepted and lightly edited extracted items outweigh dismissed ones
- users report lower manual triage effort
- users report fewer missed tasks or updates

## Stage 2: V1

### Objective

Turn the MVP loop into a credible paid family operations product.

### Strategic Focus

Deepen convenience and trust without broadening into generic family-app categories.

### New Capabilities

- Gmail connection
- better threading and change detection
- search
- notification center
- improved calendar view
- child profiles
- more robust history and archive
- stronger review handling for ambiguous items

### Commercial Goal

Launch a consumer subscription with founder pricing and early cohorts.

### What Must Be True To Advance

- households continue using the action inbox after initial novelty
- partner involvement increases meaningfully
- automatic intake provides obvious convenience gains
- pricing feels justified by reduced friction and fewer misses

## Stage 3: V2

### Objective

Broaden intake and support more caregiver-heavy coordination without losing product clarity.

### Strategic Focus

Expand source coverage before expanding lifestyle breadth.

### New Capabilities

- Outlook connection
- screenshot upload
- PDF upload
- stronger low-confidence review for non-email inputs
- repeat-until-complete reminders
- caregiver roles with scoped visibility
- stronger waiting-on flows
- more robust source conflict handling

### New Segment Fit

- daycare and preschool households
- sports-heavy households
- ADHD/high-overhead households
- families with active caregivers

### What Must Be True To Advance

- more intake sources increase value rather than confusion
- caregivers can participate without permission anxiety
- repeat reminders help households follow through without causing notification fatigue

## Stage 4: V3

### Objective

Expand from inbound admin triage into recurring household operations.

### Strategic Focus

Add recurring responsibilities only after the core trust layer is strong.

### New Capabilities

- recurring household responsibilities
- recurring reminders tied to ownership
- household workload visibility
- playbooks for common household operations moments
- simplified setup path for couples or shared-home households

### Strategic Expansion

The same underlying engine should now support:

- inbound family admin
- recurring household responsibilities
- shared-home coordination for non-child households

### What Must Be True To Advance

- users return even without fresh inbound communication
- recurring workflows improve retention
- couples can use the product without the product feeling child-specific

## Stage 5: V4

### Objective

Support more complex coordination networks such as multi-home, blended, and care-heavy households.

### Strategic Focus

Add handoffs, coverage, and permissions without turning the product into legal software.

### New Capabilities

- multi-home support
- advanced permissions
- pickup and handoff planning
- coverage-gap detection
- more complex notification routing
- elder-care adjacent support patterns

### What Must Be True To Advance

- complex households can coordinate clearly without confusion
- role-based visibility is understandable and trusted
- the product still feels like household ops rather than a niche legal or medical tool

## Stage 6: V5

### Objective

Become the trusted household operating layer with proactive support.

### Strategic Focus

Add proactive help only on top of well-earned trust and strong source-linked state.

### New Capabilities

- proactive conflict warnings
- preparation suggestions for upcoming commitments
- ownership rebalancing suggestions
- smarter summary and household memory layers
- forward-looking weekly coordination assistance

### Product Constraint

The product must remain reviewable and traceable. It should not become an opaque autonomous agent.

## Growth And Monetization Strategy

### Business Model

Consumer subscription.

### Why This Model Fits

- the problem is urgent, recurring, and household-level
- families already pay for convenience when the product clearly reduces overhead
- the market benchmark supports consumer pricing
- the product has room for household-wide value rather than single-user utility

### Monetization Approach

- early access cohort model
- founder pricing for first customers
- free-to-paid motion based on convenience, automation, and multi-member value

### Likely Packaging Logic

- free or lightweight trial to prove the inbox loop
- paid household plan for persistent use and advanced intake
- premium access tied to more automation, source coverage, and household coordination depth

## Success Metrics

### MVP Metrics

- forwarded messages per active household per week
- extracted items accepted versus dismissed
- weekly active households
- households with repeat use after the first success moment

### V1 Metrics

- four-week and eight-week retained households
- partner invite acceptance
- share of households with multiple active members
- reminder engagement
- conversion to paid

### V2 Metrics

- share of households using more than one intake source
- caregiver invite rate
- repeat-until-complete completion rate
- trust metrics for screenshot and PDF intake

### V3 Metrics

- recurring workflow usage
- return rate in weeks with low inbound message volume
- retention among couples and shared-home households

### V4 Metrics

- retention in complex households
- caregiver permission satisfaction
- handoff completion visibility and usage

### V5 Metrics

- proactive suggestion adoption
- reduced missed updates or unresolved conflicts
- plan upgrade rate

## Risks

### Risk 1: Product Looks Too Much Like A Smarter Calendar

If this happens, the product loses differentiation and becomes easy to compare against crowded incumbents.

### Risk 2: Too Much Scope Too Early

If the product tries to solve every family problem at once, trust will be weak and the product will feel scattered.

### Risk 3: Automation Breaks Trust

If change detection, extraction, or reminders feel unreliable, households will stop using the product as a source of truth.

### Risk 4: Partner Adoption Lags

If only one user gets value and the other remains outside the loop, the shared accountability thesis weakens.

### Risk 5: Expansion Dilutes Positioning

If later segment expansion is handled poorly, the product can become muddled across parents, couples, caregivers, and care recipients.

## What Not To Build Early

- generic grocery-list product
- meal planning
- budgeting as a large product area
- family social feed
- in-app family chat
- location tracking as a core pillar
- school CRM or school-facing tools
- custody and legal documentation workflows
- broad community features
- gamified chore systems as a central growth angle

## Acceptance Criteria By Stage

### Stage 0

Users clearly recognize the problem and respond to the action-inbox framing.

### MVP

Households trust the capture-to-action loop and use it weekly.

### V1

Households pay for the product because it saves meaningful coordination effort.

### V2

Additional sources and caregivers increase utility without reducing trust.

### V3

The product remains useful even when there is no fresh inbound message.

### V4

Complex households can coordinate safely and clearly.

### V5

Proactive help feels like relief, not like loss of control.

## Assumptions And Defaults

- language: English first
- business model: consumer subscription
- launch wedge: school-age families
- broader category: household operations
- product priority order: intake, ownership, reminders, change handling, trust
- interaction model: mobile-first and household-friendly
- expansion logic: source coverage and role complexity before lifestyle breadth

