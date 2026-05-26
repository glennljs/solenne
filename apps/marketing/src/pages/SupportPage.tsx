import {
	ArrowRight,
	ClipboardList,
	Clock3,
	LockKeyhole,
	Mail,
	MessageSquareText,
} from "lucide-react";
import { MarketingLayout } from "@/components/shared/MarketingLayout";
import { supportEmail, supportFaqs, supportTopics } from "@/content/support";
import { captureMarketingCtaClick } from "@/posthog";

const PAGE = "support" as const;

const mailtoHref = `mailto:${supportEmail}`;

export function SupportPage() {
	return (
		<MarketingLayout page={PAGE}>
			<section className="border-b border-oat bg-cream px-6 py-20 md:px-8 md:py-28">
				<div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-center">
					<div className="max-w-3xl">
						<p className="mb-4 text-sm font-medium uppercase tracking-wider text-sage">
							Solenne support
						</p>
						<h1 className="font-display text-5xl font-medium tracking-tight text-espresso md:text-6xl">
							How can we help?
						</h1>
						<p className="mt-6 max-w-2xl text-lg leading-relaxed text-espresso-75">
							Email us when something blocks your household setup, forwarding,
							review queue, reminders, account access, or a privacy request.
							We will use the details you provide to find the right account and
							help you get unstuck.
						</p>
						<div className="mt-8 flex flex-col gap-3 sm:flex-row">
							<a
								href={mailtoHref}
								onClick={() =>
									captureMarketingCtaClick({
										page: PAGE,
										location: "support_hero",
										target: "mailto_support",
									})
								}
								className="inline-flex items-center justify-center gap-2 rounded-lg bg-sage px-5 py-3 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark"
							>
								<Mail className="h-4 w-4" strokeWidth={2} />
								Email support
							</a>
							<a
								href="/privacy"
								className="inline-flex items-center justify-center gap-2 rounded-lg border border-oat bg-surface px-5 py-3 text-sm font-medium text-espresso no-underline transition-colors hover:bg-surface-hover"
							>
								Privacy policy
								<ArrowRight className="h-4 w-4" strokeWidth={2} />
							</a>
						</div>
					</div>

					<aside className="rounded-2xl border border-oat bg-surface p-6 shadow-sm">
						<div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage-light text-sage-dark">
							<MessageSquareText className="h-5 w-5" strokeWidth={2} />
						</div>
						<h2 className="mt-5 text-2xl font-medium text-espresso">
							For faster help
						</h2>
						<ul className="mt-4 space-y-3 text-sm leading-relaxed text-espresso-75">
							<li>Include the email address you use for Solenne.</li>
							<li>Tell us the household, invite, or forwarded message involved.</li>
							<li>Describe what you expected and what happened instead.</li>
							<li>Add your device or browser if the issue is app-related.</li>
						</ul>
						<p className="mt-5 border-t border-oat pt-5 text-sm leading-relaxed text-espresso-50">
							If your request is about deletion, access, privacy, or security,
							say that clearly in the subject line.
						</p>
					</aside>
				</div>
			</section>

			<section className="px-6 py-20 md:px-8">
				<div className="mx-auto max-w-6xl">
					<div className="max-w-2xl">
						<p className="mb-3 text-sm font-medium uppercase tracking-wider text-sage">
							Common support areas
						</p>
						<h2 className="text-4xl font-medium text-espresso">
							What we can help with
						</h2>
					</div>

					<div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
						{supportTopics.map((topic) => (
							<article
								key={topic.title}
								className="rounded-xl border border-oat bg-surface p-6 shadow-sm"
							>
								<h3 className="text-xl font-medium text-espresso">
									{topic.title}
								</h3>
								<p className="mt-3 text-sm leading-relaxed text-espresso-75">
									{topic.description}
								</p>
							</article>
						))}
					</div>
				</div>
			</section>

			<section className="border-y border-oat bg-surface px-6 py-16 md:px-8">
				<div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
					<div className="flex gap-4">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sage-light text-sage-dark">
							<Clock3 className="h-5 w-5" strokeWidth={2} />
						</div>
						<div>
							<h2 className="text-xl font-medium text-espresso">
								Response expectations
							</h2>
							<p className="mt-2 text-sm leading-relaxed text-espresso-75">
								We reply as soon as we can. If an issue blocks account access or
								a time-sensitive household workflow, mention that up front.
							</p>
						</div>
					</div>
					<div className="flex gap-4">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sage-light text-sage-dark">
							<ClipboardList className="h-5 w-5" strokeWidth={2} />
						</div>
						<div>
							<h2 className="text-xl font-medium text-espresso">
								Account and data requests
							</h2>
							<p className="mt-2 text-sm leading-relaxed text-espresso-75">
								Use support for deletion, access, privacy, and security requests.
								We may verify account or household authority first.
							</p>
						</div>
					</div>
					<div className="flex gap-4">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sage-light text-sage-dark">
							<LockKeyhole className="h-5 w-5" strokeWidth={2} />
						</div>
						<div>
							<h2 className="text-xl font-medium text-espresso">
								Keep sensitive details minimal
							</h2>
							<p className="mt-2 text-sm leading-relaxed text-espresso-75">
								Send only what is needed to explain the issue. We can ask for
								more context if it is required to investigate.
							</p>
						</div>
					</div>
				</div>
			</section>

			<section className="px-6 py-20 md:px-8">
				<div className="mx-auto max-w-3xl">
					<p className="mb-3 text-sm font-medium uppercase tracking-wider text-sage">
						Support FAQ
					</p>
					<h2 className="text-4xl font-medium text-espresso">
						Before you email
					</h2>
					<div className="mt-8 divide-y divide-oat rounded-2xl border border-oat bg-surface">
						{supportFaqs.map((faq) => (
							<details key={faq.question} className="group p-6">
								<summary className="cursor-pointer list-none text-lg font-medium text-espresso">
									<span className="inline-flex w-full items-center justify-between gap-4">
										{faq.question}
										<span className="text-2xl leading-none text-sage group-open:rotate-45">
											+
										</span>
									</span>
								</summary>
								<p className="mt-3 text-base leading-relaxed text-espresso-75">
									{faq.answer}
								</p>
							</details>
						))}
					</div>
				</div>
			</section>
		</MarketingLayout>
	);
}
