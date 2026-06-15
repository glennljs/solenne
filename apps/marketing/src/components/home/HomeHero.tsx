import { ArrowRight, Paperclip } from "lucide-react";
import { appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";

/**
 * Editorial hero: the newsletter rendered as an annotated document. Footnote
 * markers in the email body map to margin notes — the items Solenne put on
 * the calendar. The artifact *is* the product explanation.
 */

type MarginNote = {
	n: number;
	label: string;
	chip: string;
	text: string;
	date: string;
	fromAttachment?: boolean;
};

const marginNotes: MarginNote[] = [
	{
		n: 1,
		label: "Event",
		chip: "bg-type-event/10 text-type-event",
		text: "Picture Day",
		date: "Thu, Oct 17",
	},
	{
		n: 2,
		label: "Form",
		chip: "bg-type-form/10 text-type-form",
		text: "Photo permission form",
		date: "due Wed, Oct 16",
	},
	{
		n: 3,
		label: "Event",
		chip: "bg-type-event/10 text-type-event",
		text: "Museum field trip",
		date: "Fri, Oct 25",
		fromAttachment: true,
	},
	{
		n: 4,
		label: "Payment",
		chip: "bg-type-payment/10 text-type-payment",
		text: "$12 museum fee",
		date: "due Oct 21",
		fromAttachment: true,
	},
];

function Fn({ n }: { n: number }) {
	return (
		<sup className="ml-px select-none font-display text-[0.68em] font-semibold text-sage">
			{n}
		</sup>
	);
}

function AnnotatedNewsletter() {
	return (
		<figure className="m-0">
			<div className="overflow-hidden rounded-xl border border-oat bg-surface shadow-lg">
				{/* Sender line */}
				<div className="flex items-baseline justify-between gap-3 border-b border-oat-light bg-oat-light/40 px-5 py-3.5 sm:px-7">
					<p className="m-0 truncate text-[0.8rem] font-medium text-espresso">
						Lincoln Elementary{" "}
						<span className="font-normal text-espresso-50">
							— Week 9 Family Bulletin
						</span>
					</p>
					<span className="shrink-0 text-[0.7rem] text-espresso-50">
						Tue 8:14 AM
					</span>
				</div>

				<div className="grid sm:grid-cols-[1fr_11rem]">
					{/* The letter */}
					<div className="px-5 py-5 font-display text-[0.92rem] leading-[1.75] text-espresso-75 sm:px-7 sm:py-6">
						<p className="m-0 text-stone">
							Dear families — what a week! A huge thank-you to everyone who
							baked, volunteered, and showed up for the fall bake sale…
						</p>
						<p className="m-0 mt-3.5">
							A few reminders:{" "}
							<span className="rounded bg-type-event/15 px-1 font-medium text-type-event">
								picture day is Thursday, October 17
							</span>
							<Fn n={1} /> and students need their{" "}
							<span className="rounded bg-type-form/15 px-1 font-medium text-type-form">
								signed photo permission form in by Wednesday
							</span>
							<Fn n={2} />.
						</p>
						<p className="m-0 mt-3.5 text-stone">
							In other news, the library renovation continues, we are still
							collecting box tops, and the lost-and-found is overflowing
							(again)…
						</p>
						<div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-lg border border-oat bg-cream px-3 py-2 font-body text-xs text-espresso-75">
							<Paperclip
								className="h-3.5 w-3.5 shrink-0 text-espresso-50"
								aria-hidden="true"
							/>
							<span className="truncate">field-trip-flyer.pdf</span>
							<Fn n={3} />
							<Fn n={4} />
						</div>
					</div>

					{/* Margin notes */}
					<div className="border-t border-oat-light px-5 py-4 sm:border-l sm:border-t-0 sm:px-4 sm:py-6">
						<p className="m-0 mb-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-sage-dark">
							On your calendar
						</p>
						<ol className="m-0 grid list-none grid-cols-2 gap-3.5 p-0 sm:grid-cols-1">
							{marginNotes.map((note) => (
								<li key={note.n}>
									<div className="flex items-center gap-1.5">
										<span className="font-display text-[0.7rem] font-semibold text-sage">
											{note.n}
										</span>
										<span
											className={`inline-flex rounded-full px-1.5 py-px text-[0.62rem] font-semibold ${note.chip}`}
										>
											{note.label}
										</span>
										{note.fromAttachment && (
											<Paperclip
												className="h-2.5 w-2.5 text-stone"
												aria-label="From the attached flyer"
											/>
										)}
									</div>
									<p className="m-0 mt-1 text-[0.8rem] font-medium leading-snug text-espresso">
										{note.text}
									</p>
									<p className="m-0 text-[0.7rem] text-espresso-50">
										{note.date}
									</p>
								</li>
							))}
						</ol>
					</div>
				</div>
			</div>
			<figcaption className="mt-3 text-center font-display text-sm italic text-espresso-50">
				One newsletter, read for you — four things you&rsquo;ll never have to
				find.
			</figcaption>
		</figure>
	);
}

export function HomeHero() {
	return (
		<section className="relative overflow-hidden">
			<div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-6 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
				<div className="animate-slide-up">
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						For the parent who reads everything
					</p>
					<h1 className="mb-0 mt-4 max-w-[16ch] text-[clamp(2.6rem,5.4vw,4.1rem)] font-medium leading-[1.04] tracking-[-0.025em]">
						Forward the school email.{" "}
						<em className="font-normal italic text-sage-dark">
							Consider it handled.
						</em>
					</h1>
					<p className="mb-0 mt-5 max-w-[42ch] text-base leading-relaxed text-espresso-50 md:text-lg">
						Solenne reads the newsletter, the flyer, the PDF — then puts every
						date, form, and fee on your family&rsquo;s shared calendar.
					</p>
					<div className="mt-8 flex flex-wrap items-center gap-4">
						<a
							href={appSignUpUrl()}
							onClick={() =>
								captureMarketingCtaClick({
									page: "home",
									location: "hero_primary",
									target: "sign_up",
								})
							}
							className="group inline-flex items-center gap-2 rounded-xl bg-sage px-6 py-3 text-base font-medium text-white no-underline shadow-md transition-all hover:bg-sage-dark hover:shadow-lg"
						>
							Get started free
							<ArrowRight
								className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</a>
						<a
							href="#how-it-works"
							onClick={() =>
								captureMarketingCtaClick({
									page: "home",
									location: "hero_secondary",
									target: "how_it_works",
								})
							}
							className="text-base font-medium text-espresso-75 underline decoration-oat decoration-2 underline-offset-4 transition-colors hover:text-espresso hover:decoration-sage"
						>
							See how it works
						</a>
					</div>
					<p className="mb-0 mt-4 text-xs text-espresso-50">
						Free for early households &middot; No credit card
					</p>
				</div>

				<div className="animate-slide-up" style={{ animationDelay: "150ms" }}>
					<AnnotatedNewsletter />
				</div>
			</div>
		</section>
	);
}
