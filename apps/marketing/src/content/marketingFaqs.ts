export const marketingFaqs = [
	{
		id: "email_access",
		question: "How does Solenne access my emails?",
		answer:
			"You can either forward emails to your Solenne address yourself, or set up Gmail forwarding so matching emails reach Solenne automatically. You decide which messages are sent into the service.",
	},
	{
		id: "email_types",
		question: "What kind of emails can Solenne process?",
		answer:
			"Solenne is optimized for school emails, but any household task email can be used: activity updates, coach notes, appointment reminders, payment requests, forms, signup links, and other messages that contain something your household needs to track or do.",
	},
	{
		id: "item_types",
		question: "What types of items does it extract?",
		answer:
			"Solenne recognizes 8 types: tasks, events, deadlines, payments, forms to sign, items to pick up, things to bring, and general FYIs. Each gets its own color and icon in your calendar.",
	},
	{
		id: "calendar_control",
		question: "Does it automatically add things to my calendar?",
		answer:
			'No, and that is by design. Extracted items appear as "candidates" in your review queue. You approve, dismiss, or edit each one before it hits the shared calendar. You stay in control.',
	},
	{
		id: "family_access",
		question: "Can my whole family use it?",
		answer:
			"Yes. You create a household and invite authorized adult members, such as your partner, co-parent, caregiver, or nanny. Everyone gets their own login but shares the same calendar and task list.",
	},
	{
		id: "privacy",
		question: "Is my family's data kept private?",
		answer:
			"Yes. Privacy is foundational to Solenne. We only use your family's data to provide the service: processing the emails you choose to send, extracting planning items, and supporting your household account. We'll never sell your personal information or use your family's data to train public AI models.",
	},
	{
		id: "extraction_accuracy",
		question: "How accurate is the extraction?",
		answer:
			"Extracted items always land in your review queue first — you approve, edit, or dismiss each one before it joins the shared calendar, so nothing gets added without you seeing it. We still recommend keeping official school, activity, or payment records as the source of truth.",
	},
	{
		id: "pricing",
		question: "Is it free?",
		answer:
			"Solenne is currently free for early households. We're working on fair, simple pricing for when we open paid plans. Early-access households will get advance notice before any billing begins, plus early-user pricing once paid plans launch.",
	},
] as const;
