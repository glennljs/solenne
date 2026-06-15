import { Check, CornerUpRight } from "lucide-react";

const features = [
	"Reads inside PDFs, flyers, and photo attachments — not just the email body.",
	"Everything lands as a draft for your okay — never auto-added.",
	"Then just ask: “what came in from school this week?”",
];

const extracted = [
	{
		tone: "bg-type-event/10 text-type-event",
		label: "Event",
		text: "Picture Day",
		when: "Oct 17",
	},
	{
		tone: "bg-type-form/10 text-type-form",
		label: "Form",
		text: "Permission form due",
		when: "Oct 16",
	},
	{
		tone: "bg-type-payment/10 text-type-payment",
		label: "Payment",
		text: "$12 museum fee",
		when: "from flyer",
	},
	{
		tone: "bg-type-task/10 text-type-task",
		label: "Task",
		text: "Pack a field-trip lunch",
		when: "Oct 25",
	},
];

export function V2Email() {
	return (
		<section id="email" className="scroll-mt-16">
			<div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-6 py-20 md:px-8 md:py-28 lg:grid-cols-2 lg:gap-16">
				<div>
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						Don&rsquo;t want to type it? Forward it.
					</p>
					<h2 className="mb-0 mt-4 text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
						Your inbox feeds Sol{" "}
						<em className="font-normal italic text-sage-dark">on its own.</em>
					</h2>
					<p className="mb-0 mt-4 max-w-[48ch] text-base leading-relaxed text-espresso-50">
						Forward the newsletter, the coach&rsquo;s update, the PDF flyer.
						Sol pulls out every date, fee, form, and to-do — and queues them
						for your okay.
					</p>
					<ul className="m-0 mt-6 flex list-none flex-col gap-3 p-0">
						{features.map((text) => (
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

				<figure className="m-0">
					<div
						className="overflow-hidden rounded-xl border border-oat bg-surface shadow-lg"
						role="img"
						aria-label="Example of a forwarded school email and the items Sol extracted from it"
					>
						{/* Header bar — rhymes with the hero's chat card */}
						<div className="flex items-baseline justify-between gap-3 border-b border-oat-light bg-oat-light/40 px-5 py-3.5 sm:px-7">
							<p className="m-0 truncate text-[0.8rem] font-medium text-espresso">
								Lincoln Elementary{" "}
								<span className="font-normal text-espresso-50">
									— Weekly Newsletter
								</span>
							</p>
							<span className="shrink-0 text-[0.7rem] text-espresso-50">
								Fwd
							</span>
						</div>

						<div className="px-5 py-5 sm:px-7 sm:py-6">
							<p className="m-0 inline-flex max-w-full items-center gap-2 rounded-lg border border-oat bg-cream px-3 py-2 text-xs text-espresso-75">
								<CornerUpRight
									className="h-3.5 w-3.5 shrink-0 text-sage"
									aria-hidden="true"
								/>
								Forwarded to{" "}
								<span className="truncate font-mono text-sage-dark">
									lee-family@solenne.app
								</span>
							</p>

							{/* The unread email, reduced to skeleton lines */}
							<div className="mt-4 flex flex-col gap-2" aria-hidden="true">
								<div className="h-2 w-[92%] rounded-full bg-oat-light" />
								<div className="h-2 w-[78%] rounded-full bg-oat-light" />
								<div className="h-2 w-[85%] rounded-full bg-oat-light" />
							</div>

							<div className="mt-5 flex items-center gap-2.5">
								<span className="inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-sage">
									<Check
										className="h-3 w-3 text-white"
										strokeWidth={3}
										aria-hidden="true"
									/>
								</span>
								<span className="shrink-0 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-sage-dark">
									Sol pulled out
								</span>
								<span className="h-px flex-1 bg-oat-light" aria-hidden="true" />
							</div>

							<div className="mt-3 flex flex-col gap-1.5">
								{extracted.map((item) => (
									<div
										key={item.text}
										className="flex items-center gap-2 rounded-lg border border-oat-light bg-cream px-2.5 py-2"
									>
										<span
											className={`inline-flex shrink-0 rounded-full px-1.5 py-px text-[0.62rem] font-semibold ${item.tone}`}
										>
											{item.label}
										</span>
										<span className="min-w-0 flex-1 truncate text-[0.78rem] font-medium text-espresso">
											{item.text}
										</span>
										<span className="shrink-0 text-[0.68rem] text-espresso-50">
											{item.when}
										</span>
									</div>
								))}
							</div>
						</div>
					</div>
					<figcaption className="mt-3 text-center font-display text-sm italic text-espresso-50">
						You never typed a word — and nothing lands without your okay.
					</figcaption>
				</figure>
			</div>
		</section>
	);
}
