export function FAQ() {
	const faqs = [
		{
			question: "What exactly does Solenne pull out of a message?",
			answer:
				"Solenne extracts the things families actually need to act on: events, deadlines, forms, payments, reminders, schedule changes, and what each person needs to bring or do.",
		},
		{
			question: "Does it only work for email?",
			answer:
				"No. Solenne is built for the real mix of family coordination: school emails, activity updates, logistics notes, and household communication that usually lives across multiple channels.",
		},
		{
			question: "What happens after something is extracted?",
			answer:
				"It gets turned into a clear household plan: the right date on the calendar, the right reminder at the right time, and the right task assigned to the right person.",
		},
		{
			question: "Do I need a new workflow to use it?",
			answer:
				"No. The point is to reduce coordination work, not create more of it. Solenne is designed to fit into the tools and habits your family already has.",
		},
		{
			question: "What about privacy?",
			answer:
				"Your inbox stays private. Solenne extracts action items from family communications, but does not store, sell, or train on your emails.",
		},
		{
			question: "Who is Solenne for?",
			answer:
				"Families juggling school schedules, activities, childcare, forms, payments, pickups, and partner coordination, especially when critical details are scattered across too many messages.",
		},
	];

	return (
		<section className="border-t border-card-border bg-[#f7f4ee] px-[5vw] py-[clamp(56px,9vw,132px)]">
			<div className="mx-auto max-w-[900px]">
				<div className="mb-8 sm:mb-14 text-center">
					<p className="mb-3 font-mono text-xs uppercase tracking-[0.24em] text-accent">
						FAQ
					</p>
					<h2 className="font-display text-[clamp(24px,3.4vw,42px)] font-extrabold tracking-tight text-text-on-light">
						Questions about how Solenne works.
					</h2>
				</div>
				<div className="space-y-3 sm:space-y-4">
					{faqs.map((faq) => (
						<details
							key={faq.question}
							className="group rounded-2xl border border-card-border bg-white px-4 sm:px-6 py-4 sm:py-5 shadow-[0_10px_32px_rgba(0,0,0,0.03)]"
						>
							<summary className="flex cursor-pointer list-none items-center justify-between gap-3 sm:gap-4 font-display text-base sm:text-lg font-bold text-text-on-light marker:content-none">
								<span>{faq.question}</span>
								<span className="text-xl sm:text-2xl font-light text-accent transition-transform duration-200 group-open:rotate-45">
									+
								</span>
							</summary>
							<p className="pt-3 sm:pt-4 pr-6 sm:pr-8 text-sm sm:text-[15px] leading-relaxed text-body-text">
								{faq.answer}
							</p>
						</details>
					))}
				</div>
			</div>
		</section>
	);
}
