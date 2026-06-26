import { ArrowRight } from "lucide-react";

import { appSignUpUrl } from "@/lib/appUrl";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

const PAGE = "about" as const;

const principles = [
	{
		title: "Reviewable, not automatic",
		body: "Solenne suggests dates, tasks, and reminders from your family's emails — but you review and edit everything before it enters your plan. Nothing is added behind your back.",
	},
	{
		title: "Traceable by design",
		body: "Every item links back to the email it came from, so you can always see why a date, form, or fee showed up and trust what's on your calendar.",
	},
	{
		title: "Shared by default",
		body: "Family logistics are rarely one person's job. Solenne is built for households and coparents to share the same inbox, plan, and ownership.",
	},
];

export function AboutPage() {
	return (
		<MarketingLayout page={PAGE}>
			<section className="px-6 py-20 md:px-8 md:py-28">
				<div className="mx-auto max-w-3xl">
					<p className="text-sm font-medium uppercase tracking-wider text-sage">
						About Solenne
					</p>
					<h1 className="mt-3 font-display text-4xl font-medium leading-[1.1] tracking-tight text-espresso md:text-5xl">
						Family life, finally organized
					</h1>
					<p className="mt-6 text-lg leading-relaxed text-espresso-75">
						Solenne is a household operations product for families. It turns
						the school emails, coach updates, newsletters, forms, deadlines,
						fees, and schedule changes that pile up in your inbox into dates,
						tasks, reminders, and clear ownership — in one shared plan.
					</p>

					<div className="mt-12 space-y-8">
						<div>
							<h2 className="font-display text-2xl font-medium tracking-tight text-espresso">
								Why we built it
							</h2>
							<p className="mt-4 text-base leading-relaxed text-espresso-75">
								The invisible work of running a family — reading every
								message, catching every date, remembering every form — quietly
								lands on one person. Solenne exists to make that work visible
								and shared, so important things stop slipping through the
								cracks and no single parent has to hold it all in their head.
							</p>
						</div>

						<div>
							<h2 className="font-display text-2xl font-medium tracking-tight text-espresso">
								What we believe
							</h2>
							<div className="mt-5 grid gap-5">
								{principles.map((principle) => (
									<div
										key={principle.title}
										className="rounded-2xl border border-oat bg-surface p-6"
									>
										<h3 className="font-display text-lg font-medium tracking-tight text-espresso">
											{principle.title}
										</h3>
										<p className="mt-2 text-[0.9375rem] leading-relaxed text-espresso-75">
											{principle.body}
										</p>
									</div>
								))}
							</div>
						</div>

						<div>
							<h2 className="font-display text-2xl font-medium tracking-tight text-espresso">
								What Solenne is not
							</h2>
							<p className="mt-4 text-base leading-relaxed text-espresso-75">
								Solenne is not a generic AI assistant, a custody or legal tool,
								or a social network. It's a focused, reviewable way to turn
								incoming family communication into a plan you can trust.
							</p>
						</div>
					</div>

					<div className="mt-12 rounded-2xl border border-oat bg-cream p-8 text-center">
						<h2 className="font-display text-2xl font-medium tracking-tight text-espresso">
							Ready to clear your family inbox?
						</h2>
						<p className="mt-3 text-base leading-relaxed text-espresso-50">
							Start with a 14-day free trial, then $9.99/month.
						</p>
						<a
							href={appSignUpUrl()}
							className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-sage px-6 py-3 text-base font-medium text-white no-underline shadow-md transition-colors hover:bg-sage-dark hover:shadow-lg"
						>
							Start free trial
							<ArrowRight aria-hidden="true" className="h-4 w-4" />
						</a>
					</div>
				</div>
			</section>
		</MarketingLayout>
	);
}
