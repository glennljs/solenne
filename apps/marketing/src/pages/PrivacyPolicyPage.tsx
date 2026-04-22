import { useEffect } from "react";
import { Logo } from "@/components/shared/Logo";
import {
	captureMarketingNavigationClick,
	captureMarketingPageView,
} from "@/posthog";

export function PrivacyPolicyPage() {
	useEffect(() => {
		captureMarketingPageView("privacy");
	}, []);

	return (
		<div className="min-h-screen bg-cream text-espresso">
			<header className="border-b border-oat bg-cream/90 backdrop-blur-md">
				<div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-5 md:px-8">
					<Logo size="sm" />
					<a
						href="/"
						onClick={() =>
							captureMarketingNavigationClick({
								page: "privacy",
								location: "header",
								target: "home",
								hrefKind: "route",
							})
						}
						className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
					>
						Back to home
					</a>
				</div>
			</header>

			<main className="px-6 py-16 md:px-8 md:py-20">
				<div className="mx-auto max-w-3xl">
					<p className="mb-3 text-sm font-medium uppercase tracking-wider text-sage">
						Privacy Policy
					</p>
					<h1 className="font-display text-4xl font-medium tracking-tight text-espresso">
						How Solenne handles waitlist information
					</h1>
					<p className="mt-3 text-sm text-espresso-50">
						Effective date: March 27, 2026
					</p>

					<div className="mt-12 space-y-8">
						<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
							<h2 className="text-2xl font-medium text-espresso">What we collect</h2>
							<p className="mt-3 text-base leading-relaxed text-espresso-75">
								When you join the Solenne waitlist, we collect the email address
								you submit through the form.
							</p>
						</section>

						<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
							<h2 className="text-2xl font-medium text-espresso">How we use it</h2>
							<p className="mt-3 text-base leading-relaxed text-espresso-75">
								We use your email address only to:
							</p>
							<ul className="mt-4 space-y-2 pl-5 text-base leading-relaxed text-espresso-75">
								<li>hold your place on the waitlist, and</li>
								<li>contact you about access to Solenne.</li>
							</ul>
						</section>

						<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
							<h2 className="text-2xl font-medium text-espresso">What we do not do</h2>
							<ul className="mt-4 space-y-2 pl-5 text-base leading-relaxed text-espresso-75">
								<li>We do not sell your email address.</li>
								<li>
									We do not share your email address with third parties for their
									own marketing.
								</li>
								<li>
									We do not use your email address for unrelated marketing
									emails.
								</li>
							</ul>
						</section>

						<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
							<h2 className="text-2xl font-medium text-espresso">How long we keep it</h2>
							<p className="mt-3 text-base leading-relaxed text-espresso-75">
								We keep your email address for as long as needed to manage the
								waitlist and contact you about Solenne access, unless you ask us
								to delete it sooner.
							</p>
						</section>

						<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
							<h2 className="text-2xl font-medium text-espresso">Your choices</h2>
							<p className="mt-3 text-base leading-relaxed text-espresso-75">
								You can ask us to delete your email address from the waitlist at
								any time by contacting us at{" "}
								<a
									href="mailto:solenneapp@gmail.com"
									onClick={() =>
										captureMarketingNavigationClick({
											page: "privacy",
											location: "choices",
											target: "contact",
											hrefKind: "mailto",
										})
									}
									className="text-sage underline decoration-sage/30 underline-offset-4"
								>
									solenneapp@gmail.com
								</a>
								.
							</p>
						</section>

						<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
							<h2 className="text-2xl font-medium text-espresso">Contact</h2>
							<p className="mt-3 text-base leading-relaxed text-espresso-75">
								If you have questions about this privacy policy, contact{" "}
								<a
									href="mailto:solenneapp@gmail.com"
									onClick={() =>
										captureMarketingNavigationClick({
											page: "privacy",
											location: "contact",
											target: "contact",
											hrefKind: "mailto",
										})
									}
									className="text-sage underline decoration-sage/30 underline-offset-4"
								>
									solenneapp@gmail.com
								</a>
								.
							</p>
						</section>
					</div>
				</div>
			</main>
		</div>
	);
}
