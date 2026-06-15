/**
 * Replaces the illustrative-testimonial carousel with something true: a short
 * signed note from the one person who builds Solenne.
 */
export function FounderNote() {
	return (
		<section className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
			<div className="mx-auto max-w-2xl">
				<img
					src="/brand-mark.svg"
					alt=""
					aria-hidden="true"
					className="h-9 w-9"
				/>
				<p className="m-0 mt-6 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
					A note from the founder
				</p>
				<div className="mt-5 space-y-5 font-display text-xl leading-[1.6] text-espresso-75 md:text-[1.35rem]">
					<p className="m-0">
						In most households, one person quietly becomes the system — the one
						who reads every email, catches every date, remembers every form.
						Solenne exists so that job stops living in someone&rsquo;s head.
					</p>
					<p className="m-0">
						I&rsquo;m building it as one person too: carefully, without a growth
						team, for households that just need it to work. If something&rsquo;s
						off,{" "}
						<a
							href="mailto:support@solenne.life"
							className="text-espresso underline decoration-oat decoration-2 underline-offset-4 transition-colors hover:decoration-sage"
						>
							email me
						</a>{" "}
						— I&rsquo;m the one who answers.
					</p>
				</div>
				<p className="mb-0 mt-8 font-display text-2xl italic text-espresso">
					— Glenn
				</p>
				<p className="m-0 mt-1 text-sm text-espresso-50">Founder, Solenne</p>
			</div>
		</section>
	);
}
