export function ProblemSection() {
	return (
		<section className="relative border-y border-card-border bg-[#f3f1ec] px-[5vw] py-[clamp(64px,10vw,160px)] text-center">
			<h2 className="mx-auto mb-8 sm:mb-12 font-display text-[clamp(24px,4vw,48px)] font-extrabold tracking-tight text-text-on-light">
				You're not disorganized. Your tools are.
			</h2>
			<div className="mb-8 sm:mb-12 flex flex-col gap-2 sm:gap-3">
				<p className="text-[clamp(15px,2vw,20px)] leading-relaxed text-body-text/70">
					The school email with the permission slip buried on page 3.
				</p>
				<p className="text-[clamp(15px,2vw,20px)] leading-relaxed text-body-text/70">
					The WhatsApp thread where the pickup changed at 2pm.
				</p>
				<p className="text-[clamp(15px,2vw,20px)] leading-relaxed text-body-text/70">
					The calendar event your partner added but never mentioned.
				</p>
				<p className="text-[clamp(15px,2vw,20px)] leading-relaxed text-body-text/70">
					The schedule only you know — that you've explained three times this
					week.
				</p>
			</div>
			<p className="mx-auto max-w-xl font-display text-[clamp(16px,2vw,22px)] font-semibold leading-relaxed text-accent">
				Solenne reads them all. Builds one plan. Tells the right person.
			</p>
		</section>
	);
}
