# Crazy Ideas — Innovative / "Wow" Feature Brainstorm

Brainstormed 2026-07-02. Deliberately ambitious ideas, each grounded in machinery Solenne already has but pushed to "wait, it does *what*?" territory. Roughly ordered from most wow to most speculative. These are sketches, not plans — see the individual product-plan docs for the near-term roadmap (kid tags, capture detail, caregiver handoff, ICS feed, share to Solenne).

## 1. Autopilot — Solenne *does* the admin, not just tracks it

The endgame of the capture-detail plan. Today the dream flow ends at a "Pay now" button; Autopilot closes the loop: for a form item, Solenne opens the school's form in an agent-driven browser, fills it from a **Household Fact Vault** (kid DOB, allergies, GP, emergency contacts, photo-consent stance — the same 12 answers every school form asks), and presents a filled preview to approve with one tap. Payments could follow later with a stored card and a hard per-transaction confirm. The vault alone is a shippable Phase 1 (copy-paste chips when a form is open in the in-app browser); the computer-use agent is the moonshot Phase 2. This is the feature that changes the category — from "remembers your admin" to "your admin is handled."

## 2. Household Memory — ask anything about everything you've ever forwarded

Solenne already ingests and normalizes every school email, then effectively discards the non-actionable content. Embed it all instead, and Ask becomes a family paper-trail brain: "what was the pool gate code?", "what size did we order Maya's PE kit in?", "when's the last day of term again?", "what did the newsletter say about the residential trip?" Zero new capture behavior required — the corpus already flows in — and it makes every forwarded email retroactively valuable, which strengthens the forwarding habit itself. Technically it's an embeddings index over `messages` plus a retrieval tool for the assistant. Probably the highest wow-per-engineering-hour on this list.

## 3. Collision Radar — Solenne notices Thursday is broken before you do

Items have times and locations; parents' work calendars are one ICS *read* away (the mirror image of the subscribe feed already planned). Solenne can then detect physically impossible days ahead of time: two pickups 20 minutes apart across town, a 3pm event during a meeting, a bring-item due the morning after a late event. Surface it as a calm, early warning — "Thursday has a conflict: Maya's pickup overlaps your 3:15" — days out, not the morning of. One care point: keep it about *the day being broken*, never about *who does more*; framing it as forward-looking logistics (not scorekeeping) stays inside the strategy's imbalance rule.

## 4. The Nana Line — a phone number the grandparent can call

The handoff link's crazy sibling. Some caregivers won't open links; everyone can dial a number. A voice agent (Twilio + realtime voice model) answers grounded in exactly the handoff-link projection — "What time is pickup?" "3:15, and Maya needs her swim kit" — scoped to an active handoff token, so the privacy boundary is identical to the page. Nobody in this category has anything like it, and it's the kind of thing that gets talked about at the school gate, which for a solo-founder growth budget *is* the marketing.

## 5. Fridge Mode — the ambient kitchen display

A full-screen, large-type "today + tomorrow" view designed to run permanently on an old tablet magneted to the fridge (or a kiosk-mode e-ink display for the enthusiasts). Live Convex queries mean it updates the moment plans change — the paper family calendar, except never stale. Honestly *not* crazy to build (one lean public-ish route, close cousin of the handoff page rendering) but it feels crazy in the kitchen, it makes the product visible to the whole household including the non-operator partner, and hardware-adjacent features photograph beautifully for marketing.

## 6. Linked Households — the birthday-party handshake

A big share of household admin involves *other* families: parties, carpools, playdates. Let two Solenne households link on a single event — the host shares "Maya's party, Sat 2pm" as a live invitation; the receiving household one-taps it into their own calendar, RSVPs, and sees updates if the time changes. It's the handoff link upgraded from read-only page to item-level federation, and the only idea here with a real network effect: every party invite is an acquisition channel where the invite *is* the product demo.

## 7. Solenne Wrapped — the end-of-term reveal

At term's end, a shareable recap: "This term your household handled 47 events, 12 forms, £230 in trip money; your busiest week was 9 March; not one deadline missed." Aggregated at the household level only — "you did this as a team" — so it celebrates without touching the who-does-less landmine. Cheap to build (the data is all sitting in `items` and `itemEvents`), emotionally rewarding for the operator parent who usually gets zero recognition for this labor, and the shareable card is organic marketing timed to school-gate conversation peaks (end of term).

## 8. The Almanac — Solenne predicts the email before it arrives

School years rhyme: sports day lands in June, book week in March, the residential-trip payment every autumn. After a year of a household's data (and eventually, anonymized cross-household patterns per school), Solenne can pre-warn: "Sports day usually gets announced around now — nothing captured yet." Placeholder items that upgrade themselves when the real email arrives. The most speculative idea here — it needs data accumulation and gets precision wrong easily — but it's the only one that makes the product feel like it *knows your year*, not just your inbox.

---

**If forced to pick two to pursue:** Household Memory (small build, massive perceived intelligence, reinforces the forwarding habit) and Fact Vault → Autopilot (start with the boring-but-loved vault; it lays the track toward the genuinely category-defining agent). Collision Radar is the sleeper — it pairs naturally with the planned ICS work, since the read and write sides share the calendar plumbing.
