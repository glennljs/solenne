export const marketingFaqs = [
	{
		id: "email_types",
		question: "What kind of emails can Solenne process?",
		answer:
			"Solenne is optimized for school emails, but any household task email can be used: activity updates, coach notes, appointment reminders, payment requests, forms, signup links, and other messages that contain something your household needs to track or do.",
	},
	{
		id: "attachments",
		question: "Can Solenne process PDFs, flyers, or screenshots?",
		answer:
			"Yes. Solenne can process supported attachments such as PDFs and images when they are included with a forwarded school or activity email. Extracted details still land in your review queue first, so you can confirm, edit, or dismiss anything before it reaches your calendar or task list.",
	},
	{
		id: "non_gmail",
		question: "Does Solenne work with non-Gmail accounts?",
		answer:
			"Yes. You can forward emails to your Solenne address from any email provider. Automatic forwarding setup is currently smoothest with Gmail, but most providers (Outlook, iCloud, Yahoo, school-issued addresses) support forwarding rules that work with Solenne.",
	},
	{
		id: "family_access",
		question: "Can my whole family use it?",
		answer:
			"Yes. You create a household and invite authorized adult members, such as your partner, co-parent, caregiver, or nanny. Everyone gets their own login but shares the same calendar and task list.",
	},
	{
		id: "extraction_accuracy",
		question: "How accurate is the extraction, and what if it gets something wrong?",
		answer:
			"Extracted items land in a review queue before they hit your calendar — you can edit any field, dismiss anything that's wrong, or approve it as-is. After an item is on the calendar you can still edit or delete it, and nothing ever leaves your household based on an extraction. We still recommend keeping official school, activity, or payment records as the source of truth.",
	},
	{
		id: "privacy",
		question: "Is my family's data kept private?",
		answer:
			"Yes. Privacy is foundational to Solenne. We only use your family's data to provide the service — processing the emails you choose to send, extracting planning items, and supporting your household account. We use AI providers to process individual emails on demand but never share your data for model training, and we never sell your personal information or use your family's data to train public AI models.",
		link: { href: "/privacy", label: "See privacy policy" },
	},
	{
		id: "delete_data",
		question: "Can I delete my data or cancel anytime?",
		answer:
			"Yes. You can delete individual items, clear your inbox, or close your household account at any time. There's no contract and no commitment. For full account deletion or any data request, email support@solenne.life and we'll take care of it.",
		link: { href: "mailto:support@solenne.life", label: "Email support" },
	},
	{
		id: "pricing",
		question: "How much does Solenne cost?",
		answer:
			"Solenne starts with a 14-day free trial. There is no charge today; after the trial it is $9.99/month, or $79.99/year (save 33%), unless you cancel before renewal. One free trial is available per household.",
		link: { href: "/pricing", label: "See pricing" },
	},
] as const;
