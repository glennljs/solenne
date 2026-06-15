import { Check } from "lucide-react";

const planRows = [
	{
		tone: "bg-type-form/10 text-type-form",
		label: "Form",
		text: "Permission form due",
		who: "Mom",
		whoTone: "bg-sage-light text-sage-dark",
	},
	{
		tone: "bg-type-payment/10 text-type-payment",
		label: "Payment",
		text: "$10 supply fee",
		who: "Dad",
		whoTone: "bg-type-form/10 text-type-form",
	},
	{
		tone: "bg-type-event/10 text-type-event",
		label: "Event",
		text: "Picture day outfit",
		who: "Both",
		whoTone: "bg-oat-light text-espresso-75",
	},
	{
		tone: "bg-type-deadline/10 text-type-deadline",
		label: "Deadline",
		text: "Volunteer sign-up",
		who: "Mom",
		whoTone: "bg-sage-light text-sage-dark",
	},
];

const benefits = [
	"Assign any item to anyone in the household — out loud or by tap.",
	"Reminders nudge the right person before the deadline hits.",
	"No more “I thought you were doing that.”",
];

export function V2Family() {
	return (
		<section id="family" className="scroll-mt-16 border-y border-oat bg-oat-light/40">
			<div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-6 py-20 md:px-8 md:py-28 lg:grid-cols-2 lg:gap-16">
				<figure className="order-last m-0 lg:order-first">
					<div
						className="overflow-hidden rounded-xl border border-oat bg-surface shadow-lg"
						role="img"
						aria-label="Example of the shared family plan with items assigned per person"
					>
						<div className="flex items-center justify-between gap-3 border-b border-oat-light bg-oat-light/40 px-5 py-3.5 sm:px-7">
							<p className="m-0 text-[0.8rem] font-medium text-espresso">
								This week{" "}
								<span className="font-normal text-espresso-50">— shared</span>
							</p>
							<span className="flex -space-x-1.5" aria-hidden="true">
								<span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage text-[0.55rem] font-bold text-white ring-2 ring-surface">
									M
								</span>
								<span className="flex h-5 w-5 items-center justify-center rounded-full bg-type-form text-[0.55rem] font-bold text-white ring-2 ring-surface">
									D
								</span>
								<span className="flex h-5 w-5 items-center justify-center rounded-full bg-type-task text-[0.55rem] font-bold text-white ring-2 ring-surface">
									K
								</span>
							</span>
						</div>
						<div className="flex flex-col gap-1.5 px-5 py-5 sm:px-7">
							{planRows.map((row) => (
								<div
									key={row.text}
									className="flex items-center gap-2 rounded-lg border border-oat-light bg-cream px-2.5 py-2"
								>
									<span
										className={`inline-flex shrink-0 rounded-full px-1.5 py-px text-[0.62rem] font-semibold ${row.tone}`}
									>
										{row.label}
									</span>
									<span className="min-w-0 flex-1 truncate text-[0.78rem] font-medium text-espresso">
										{row.text}
									</span>
									<span
										className={`inline-flex shrink-0 rounded-full px-2 py-px text-[0.65rem] font-semibold ${row.whoTone}`}
									>
										{row.who}
									</span>
								</div>
							))}
						</div>
					</div>
					<figcaption className="mt-3 text-center font-display text-sm italic text-espresso-50">
						&ldquo;Put the permission slip on Mom&rdquo; — and it&rsquo;s on
						Mom&rsquo;s phone.
					</figcaption>
				</figure>

				<div>
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						Built for the whole household
					</p>
					<h2 className="mb-0 mt-4 text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
						One plan.{" "}
						<em className="font-normal italic text-sage-dark">Every phone.</em>
					</h2>
					<p className="mb-0 mt-4 max-w-[48ch] text-base leading-relaxed text-espresso-50">
						Invite your partner, a coparent, grandparents, or a sitter.
						Everyone sees the same week — so the handoff is built in.
					</p>
					<ul className="m-0 mt-6 flex list-none flex-col gap-3 p-0">
						{benefits.map((text) => (
							<li
								key={text}
								className="flex items-start gap-2.5 text-[0.95rem] leading-relaxed text-espresso-75"
							>
								<span className="mt-1 inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-sage-light text-sage-dark">
									<Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
								</span>
								{text}
							</li>
						))}
					</ul>
				</div>
			</div>
		</section>
	);
}
