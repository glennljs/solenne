# Solenne Pricing & Monetisation

Working pricing plan for Solenne. Solo-founder context: minimize ongoing maintenance, keep variable costs (LLM spend) visible, and design tiers that read clearly on a single marketing page.

## What drives cost and value

**Variable cost is dominated by LLM spend on:**
1. Email body extraction (cheap — fractions of a cent per email with a small model).
2. Attachment extraction — PDFs, flyers, screenshots (5–20x more expensive per unit than bodies).

Everything else (Convex, Resend, push) is rounding error at indie scale. The schema already meters both surfaces via `households.emailProcessingCap` and `households.imageProcessingCap` (`convex/schema.ts`), and per-period usage is tracked in `householdEmailUsage` / `householdImageUsage`. Pricing plugs straight into existing instrumentation — no metered-billing system needed.

**Value is recurring and seasonal.** The pain ("buried in paragraph 6", "I thought you handled it") hits weekly for ~30+ weeks of the school year. That's enough to support a real subscription.

**Wedge ICP: two-parent / coparent households.** The `/coparenting-school-emails` landing page is the sharpest positioning. Pricing should treat this as a household subscription, not per-seat.

## Recommended tier ladder

Four tiers. The fourth is an anchor — it exists to make Family Plus look reasonable, not to sell much.

| | **Free** | **Household** | **Family Plus** | **Concierge** |
|---|---|---|---|---|
| Price (monthly) | $0 | $9 | $15 | $29 |
| Price (annual) | $0 | $79 (~27% off) | $129 (~28% off) | $249 (~28% off) |
| Emails / month | 25 | 250 | 750 | Unlimited |
| Image attachments / month | 10 | 75 | 250 | Unlimited |
| Household members | 2 | 5 | Unlimited | Unlimited |
| Forwarding addresses | 1 | 1 | Up to 3 | Unlimited |
| Calendar sync (Google / Apple) | — | ✓ | ✓ | ✓ |
| Push / digest / due reminders / assignment alerts | Email only | ✓ | ✓ | ✓ |
| Reingestion controls | — | ✓ | ✓ | ✓ |
| Custom household context (kids, schools — feeds extraction prompts) | — | — | ✓ | ✓ + founder-tuned |
| Coparent / dual-home view | — | — | ✓ | ✓ |
| SMS reminders | — | — | ✓ (rate-limited) | ✓ (higher cap) |
| Priority support | — | — | ✓ | Direct line to founder |
| Onboarding | Self-serve | Self-serve | Self-serve | 30-min 1:1 with founder |
| Roadmap access | — | — | — | Early access + vote |
| Branding in outbound emails | Solenne footer | Clean | Clean | Clean |

UI emphasis on the pricing page:

- **Household** — "Most popular" badge. This is the tier you want most paying users on.
- **Family Plus** — "Best for two homes / coparents" tag.
- **Concierge** — no badge. Quiet "For larger / blended families." On mobile, consider hiding behind a "Need more?" expand row to avoid crowding.

## Why these specific knobs

- **Free 25/10** is tight enough that an active family hits the cap mid-month during the school year, generous enough to deliver the "wow moment." Tighter than the rough 50-email note explored earlier — 25 better engineers the upgrade pressure without feeling like a tease.
- **$9 Household** sits under Maple (~$9 individual / $13 family) and Gether (~$10–20). Annual at $79 reads as "2 months free." Locks in retention, which matters more than ARPU at this stage.
- **$15 Family Plus** is anchored by Concierge above. The coparent/multi-home tier carries higher willingness-to-pay because the alternative is real friction (texting back and forth, missing handoffs).
- **Calendar sync on Household, not Plus**: sync is the most common "where do these end up" question. Putting it behind the first paid tier makes the upgrade obvious; gating it to Plus would leave free users with no clear next step.
- **Custom household context on Plus**: knowing kids' names + schools materially improves extraction accuracy on ambiguous emails. It's a real product lever, not just a paywall.
- **$29 Concierge** is the anchor. 2x the price of Plus is the sweet spot — big enough that Plus looks like obvious value, small enough that Concierge stays plausible. Loaded with line items the average buyer won't need (founder calls, custom tuning) so the eye moves down the column and lands on Plus.
- **Member caps (2 / 5 / unlimited / unlimited)** map cleanly to "me solo / family / extended (nanny + grandparents + ex-partner) / blended." No per-seat friction.

## Founders' deal — honor the early-access promise

The marketing pricing page promises early users will receive early-user pricing. Concrete offer:

**Founders' Household — $5/mo or $49/yr, locked for life.** Cap to first 200–500 households.

- Finite, scarcity-driving.
- Meaningful discount, not a token.
- "Locked for life" matters more than the dollar amount — converts early users into permanent advocates.
- Doesn't cannibalize the long-term price ladder since the cohort is small.

## What to specifically avoid

- **Per-seat pricing.** Family structure varies; adds friction every time someone adds a nanny / grandparent / coparent.
- **Per-email metered or overage billing.** Anxiety for users, support burden for a solo dev. Just have them upgrade tiers when they hit the cap.
- **A Teams / Enterprise tier.** Distraction. Households are the entire wedge.
- **À la carte add-ons** (SMS sold separately, etc.). Bundle into tiers.
- **A 30-day free trial of paid tiers on top of freemium.** Pick one funnel — freemium is already there. Doubling up complicates conversion analytics.
- **Shipping Concierge before Plus is real.** Adding a fourth tier on top of a tier that doesn't fully exist yet (coparent view, custom context) reads as fluff. Ship Plus first.

## Anchor / decoy notes for the 4-tier shape

Concierge's job is to anchor Family Plus, not to sell volume. Healthy mix at steady state:

- Free: ~60–80% of total signups
- Household: ~60–70% of *paying* users
- Family Plus: ~20–30% of paying users
- Concierge: ≤5% of paying users

If 20%+ of paying users pick Concierge, you have a delivery problem (founder calls don't scale). If 0% pick it, the anchor isn't believable — revisit naming or feature mix.

Human-touch items in Concierge (founder call, direct line, custom tuning) are real time costs. Cap them explicitly in copy: "30-min onboarding call" not "ongoing calls." Otherwise Concierge becomes a part-time consulting job.

## Open decisions

1. **Cost-of-goods sanity check before launch.** Pull the largest active household's `householdEmailUsage` / `householdImageUsage` for the last 30 days, multiply by real per-call LLM cost. If a 250-email + 75-image household costs more than ~$1.50/mo at the API, either raise prices, tighten image caps, or route attachments through a cheaper model. The cap numbers in the table assume a cheap-text model for bodies and selective image extraction.
2. **School-year framing for annual billing.** Aug–Jul aligned annual ("set it up for the school year") is emotionally truer than rolling annual. Worth testing in copy.
3. **What "coparent / dual-home view" actually means in product.** Listed as a Plus differentiator but not built. Define and ship before pricing Plus at $15.
4. **Currency / geo.** US-only at launch is fine. $9 ≈ £7 / €8.50 — still reads correctly if you expand.
5. **Refund policy on annual.** Annual is a year of cash up front but also a year of perceived risk. Lean generous (pro-rata refund within first 30 days, at minimum) to make the annual click easier.
6. **Where Concierge lives on the pricing page.** Full 4-column on desktop, "Need more?" expand-row on mobile is the cleanest pattern. Decide before redesigning the page.

## Appendix — original notes and competitor scan

Initial monetisation prompts that informed this plan:

1. Freemium max email cap (50 a month?) — landed on 25 instead, tighter pressure.
2. Reingestion option (custom reingest) — included on Household and above.
3. More configuration — partly captured via "custom household context" on Plus.
4. Custom household context — Plus and above.

Competitor reference points:

- **gether.life/pricing** — knobs: number of users, email cap, daily SMS, calendar sync, priority support.
- **familyhero.co/pricing** — knobs: number of users, email accounts per user, calendar accounts per user, data window, AI messages.
- **Maple** — ~$9 individual / ~$13 family.
- **Cozi** — free with ads, ~$30/yr premium.
- **Skylight Calendar** — hardware + ~$9/mo premium (not directly comparable but anchors family-calendar willingness-to-pay).
