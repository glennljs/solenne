import { AppWordmark } from "./AppWordmark";

export function PrivacyPolicyPage() {
	return (
		<div className="min-h-dvh bg-light text-text-on-light">
			<header className="border-b border-card-border bg-light/90 px-[5vw] py-5 backdrop-blur-xl">
				<div className="mx-auto flex w-full max-w-[900px] items-center justify-between gap-4">
					<a href="/" className="transition-opacity hover:opacity-80">
						<AppWordmark />
					</a>
					<a
						href="/"
						className="text-sm text-muted transition-colors hover:text-text-on-light"
					>
						Back to home
					</a>
				</div>
			</header>

			<main className="px-[5vw] py-16 sm:py-20">
				<div className="mx-auto max-w-[720px]">
					<p className="mb-3 font-mono text-xs uppercase tracking-[0.24em] text-accent">
						Privacy Policy
					</p>
					<h1 className="mb-4 font-display text-[clamp(32px,5vw,56px)] font-extrabold tracking-tight">
						Email Collection Only
					</h1>
					<p className="mb-10 text-sm text-muted">
						Effective date: March 27, 2026
					</p>

					<div className="space-y-8 text-[15px] leading-relaxed text-body-text">
						<section>
							<h2 className="mb-2 font-display text-2xl font-bold text-text-on-light">
								What we collect
							</h2>
							<p>
								When you join the Solenne waitlist, we collect the email address
								you submit through the form.
							</p>
						</section>

						<section>
							<h2 className="mb-2 font-display text-2xl font-bold text-text-on-light">
								How we use it
							</h2>
							<p>
								We use your email address only to:
							</p>
							<ul className="mt-3 list-disc space-y-2 pl-6">
								<li>hold your place on the waitlist, and</li>
								<li>contact you about access to Solenne.</li>
							</ul>
						</section>

						<section>
							<h2 className="mb-2 font-display text-2xl font-bold text-text-on-light">
								What we do not do
							</h2>
							<ul className="list-disc space-y-2 pl-6">
								<li>We do not sell your email address.</li>
								<li>
									We do not share your email address with third parties for their
									own marketing.
								</li>
								<li>
									We do not use your email address for unrelated marketing emails.
								</li>
							</ul>
						</section>

						<section>
							<h2 className="mb-2 font-display text-2xl font-bold text-text-on-light">
								How long we keep it
							</h2>
							<p>
								We keep your email address for as long as needed to manage the
								waitlist and contact you about Solenne access, unless you ask us
								to delete it sooner.
							</p>
						</section>

						<section>
							<h2 className="mb-2 font-display text-2xl font-bold text-text-on-light">
								Your choices
							</h2>
							<p>
								You can ask us to delete your email address from the waitlist at
								any time by contacting us at{" "}
								<a
									href="mailto:privacy@solenne.app"
									className="text-accent underline decoration-accent/30 underline-offset-4"
								>
									privacy@solenne.app
								</a>
								.
							</p>
						</section>

						<section>
							<h2 className="mb-2 font-display text-2xl font-bold text-text-on-light">
								Contact
							</h2>
							<p>
								If you have questions about this privacy policy, contact{" "}
								<a
									href="mailto:privacy@solenne.app"
									className="text-accent underline decoration-accent/30 underline-offset-4"
								>
									privacy@solenne.app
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
