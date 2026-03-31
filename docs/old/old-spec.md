**Product Spec**

Working title: `FamilyOps`

Positioning: a family operations product that automatically consolidates messy family communications into one living household plan.

Core promise: “Forward the chaos. Everything lines up.”

**1. Product Summary**
`FamilyOps` helps parents, couples, and caregivers manage family emails, activity notices, forms, deadlines, pickups, payments, shared tasks, and reminders without manually re-entering everything into calendars and task apps.

Unlike a standard family organizer, the product’s main value is not storing events. It is:
- ingesting unstructured family communications
- extracting events, tasks, forms, payments, deadlines, and reminders
- consolidating scattered details into one current household view
- reducing the manual work of sorting, copying, and forwarding
- tracking what still needs action
- keeping the whole family aligned as things change

**2. Target User**
Primary user:
- dual-income parents, couples, and caregiver-heavy households
- overwhelmed by family emails, WhatsApp groups, activity apps, calendar drift, and paper forms
- currently use a mix of Gmail, Google Calendar, Notes, and group chat

Secondary user:
- ADHD / high-overhead households
- co-parents or multi-caregiver households
- nannies / grandparents who need partial access

Not for v1:
- heavy legal co-parenting workflows
- enterprise / schools themselves

**3. Problem**
Parents do not have a calendar problem. They have an operations problem.

Current pain:
- important family/admin info arrives in long emails or app notifications
- one parent usually becomes the “household PM”
- tasks are hidden inside messages and need to be manually copied into other tools
- responsibility is unclear even when something is on the calendar
- changes are easy to miss
- the same week gets rebuilt by hand across inboxes, chats, and calendars
- forms, payments, and caregiver handoffs fall through the cracks

Current substitutes:
- Google Calendar
- Cozi / FamilyWall / TimeTree
- forwarding emails manually
- WhatsApp group threads
- fridge whiteboards
- notes and checklists

**4. Jobs To Be Done**
- “When family plans or activity info comes in, collect it for me.”
- “Turn messages into tasks, deadlines, reminders, and calendar events automatically.”
- “Show me one current family plan instead of making me stitch five places together.”
- “Show who owns what.”
- “Make sure nothing important gets missed.”
- “Keep my partner and caregivers in sync without forwarding everything.”
- “Let me trust one place for family operations.”

**5. Product Principles**
- Reduce manual household triage.
- Action over information.
- Shared clarity over personal productivity.
- Minimal manual setup.
- Default to automatic consolidation, with editing when needed.
- Every extracted item should stay understandable and easy to verify.
- Family data privacy is a core feature, not a policy footnote.

**6. Core Differentiation**
This is not “chat with your family calendar.”

The moat is:
- inbox ingestion
- family-specific entity extraction
- shared household state
- automatic consolidation into one family plan
- ownership assignment
- deadline / conflict detection
- proactive reminders and follow-up
- change-aware updates

A chatbot can summarize an email. It cannot continuously consolidate the household operating system.

**7. MVP Scope**
v1 target: shared family ops, with especially strong fit for school-age households

Included in MVP:
- Gmail / Outlook connection
- email forwarding fallback
- shared family workspace
- child profiles
- caregiver roles
- AI extraction from emails into:
  - calendar events
  - tasks
  - forms to complete
  - payments due
  - items to bring
- auto-populated family action inbox
- owner assignment
- due dates and reminder engine
- family calendar view
- quick edit / dismiss controls for extracted items
- item detail with source email link
- change detection for updated emails
- weekly digest
- mobile-first experience

Explicitly excluded from MVP:
- meal planning
- budgeting
- live chat assistant
- document autofill submission
- school directory / CRM
- deep custody/legal logs
- social planning
- household shopping

**8. User Roles**
- Admin parent: connects accounts, manages household settings
- Parent / guardian: full access to family tasks and calendar
- Caregiver: limited access to relevant children/events/tasks
- Viewer: read-only for grandparents or older kids

**9. Core Objects**
- Household
- Person
- Child
- Source account
- Message
- Extracted item
- Event
- Task
- Deadline
- Form
- Payment
- Reminder
- Ownership assignment
- Conflict
- Digest

**10. Primary User Flow**
1. Parent connects Gmail.
2. Product scans recent family-relevant emails.
3. AI extracts actionable items.
4. The household plan auto-populates with organized items such as:
   - “Soccer registration due Friday”
   - “Field trip on April 9”
   - “Bring costume on Thursday”
   - “Pickup changed to 4:30 PM”
5. Parent edits, assigns, or dismisses anything that needs adjustment.
6. Items are assigned to the right person.
7. Calendar and action queue stay current.
8. Reminders fire automatically.
9. If a follow-up email changes something, the product flags the change and updates affected items.

**11. Key Screens**
- Onboarding
- Connect Accounts
- Family Setup
- Action Inbox
- Calendar
- My Tasks
- Household Tasks
- Child Timeline
- Item Detail
- Weekly Digest
- Notification Center
- Settings / Permissions / Connected Accounts

**12. Action Inbox**
Purpose: main home screen and core differentiator.

Sections:
- Newly captured
- Due soon
- Waiting on someone
- Recently changed
- Completed

Each card shows:
- item title
- child
- source
- owner
- due date / event time
- confidence indicator
- quick actions: open, edit, assign, snooze, dismiss

**13. Calendar**
Requirements:
- unified family calendar
- color by child or owner
- badges for items needing action
- conflict highlighting
- event detail tied to original source
- toggle between schedule and ownership view

**14. AI Features**
Required AI workflows:
- family-email classification
- event extraction
- task extraction
- date/time normalization
- child/entity linking
- “bring / sign / pay / reply” intent detection
- ownership suggestions
- change detection across follow-up emails
- digest summarization

Helpful but not critical for v1:
- WhatsApp / SMS parsing
- photo-to-task extraction from paper flyers
- form autofill suggestions
- smart conflict resolution proposals

**15. AI System Requirements**
The AI system must:
- preserve enough source context for users to understand where an item came from
- output structured JSON, not prose
- expose confidence scores
- surface low-confidence extractions clearly
- treat updates as state transitions, not new events by default

Sample extraction output:
- item_type
- title
- child
- date
- start_time
- end_time
- due_date
- location
- required_action
- owner_suggestion
- notes
- source_reference
- confidence

**16. User Control and Privacy**
Because the data is sensitive, the product should:
- keep extracted items editable
- show enough source context for verification
- never auto-send messages in v1
- allow household-level privacy controls
- support per-child visibility rules
- provide full delete/export

**17. Notifications**
Types:
- new item captured
- task due soon
- deadline missed
- schedule changed
- conflict detected
- weekly Sunday digest
- daily morning summary

Rules:
- minimize noise
- batch low-priority notifications
- escalate only when due date or event is near

**18. MVP Success Metrics**
Activation:
- connect at least 1 inbox
- create household
- approve first 5 extracted items

Engagement:
- weekly active households
- items approved per household per week
- % of extracted items assigned
- weekly digest open rate

Quality:
- extraction precision
- extraction recall on known-source messages
- edit rate after approval
- missed-important-item rate

Outcome:
- number of items manually created vs AI-created
- reduction in missed deadlines
- retention at week 4 and week 8

**19. Pricing**
Recommended:
- Free: 1 parent, 1 calendar, limited monthly email processing
- Family: `$12-18/month`
- Family Plus: `$20-25/month` with more caregivers, more history, SMS/photo ingestion later

Pricing logic:
- not cheap utility pricing
- closer to “family stress reduction” software
- justified by time saved and missed-deadline reduction

**20. Go-To-Market**
Best initial audience:
- parents of K-8 children
- ADHD parent communities
- school-heavy households with sports / clubs
- parenting newsletters and creators

Early distribution:
- parent Facebook groups
- Reddit parenting communities
- school-parent influencer demos
- “forward one school email, see the magic” landing page
- concierge onboarding for first 100 families

**21. Technical Architecture**
Frontend:
- iOS first
- web admin / digest review
- Android later

Backend:
- auth + household permissions
- message ingestion pipeline
- LLM extraction service
- structured event/task store
- reminder engine
- calendar sync service
- audit log

Core integrations:
- Gmail
- Outlook
- Google Calendar
- Apple Calendar via ICS / sync bridge later

**22. MVP Milestones**
Phase 1:
- inbox connection
- household setup
- manual review queue
- event/task extraction

Phase 2:
- ownership assignment
- reminders
- weekly digest
- change detection

Phase 3:
- photo import
- smarter child linking
- caregiver roles
- limited auto-approval rules

**23. Biggest Risks**
- extraction errors destroy trust
- product becomes too broad and turns into generic family organizer
- onboarding friction if inbox connection feels invasive
- noisy reminders cause churn
- low-volume households may not see enough magic quickly

**24. How To Keep It Sharp**
Do not position it as:
- AI family assistant
- family productivity app
- smart shared calendar

Position it as:
- “the inbox-to-action layer for family life”
- “turn family chaos into a clear household plan”
- “the operating system for shared family follow-through”

**25. Recommended MVP Statement**
`FamilyOps automatically turns family emails and updates into approved calendar events, tasks, deadlines, and reminders for the right person.`

If you want, I can do the next layer and turn this into:
1. a PRD with user stories and acceptance criteria
2. a wireframe-level screen spec
3. an engineering architecture spec
4. a launch plan and landing page copy
