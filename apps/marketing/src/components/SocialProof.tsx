function Testimonial({
	quote,
	name,
	context,
	color,
	initial,
}: {
	quote: string;
	name: string;
	context: string;
	color: string;
	initial: string;
}) {
	return (
		<div className="rounded-xl border border-card-border bg-white p-5 sm:p-7 shadow-sm">
			<p className="mb-4 sm:mb-6 text-[15px] sm:text-base italic leading-relaxed text-text-on-light">
				"{quote}"
			</p>
			<div className="flex items-center gap-3">
				<div
					className="flex size-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white"
					style={{ background: color }}
				>
					{initial}
				</div>
				<div>
					<div className="text-sm font-semibold text-text-on-light">{name}</div>
					<div className="text-xs text-muted">{context}</div>
				</div>
			</div>
		</div>
	);
}

export function SocialProof() {
	return (
		<section className="relative border-y border-card-border bg-[#f3f1ec] px-[5vw] py-[clamp(80px,10vw,160px)]">
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-18 text-center font-display text-[clamp(28px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					Parents who've seen it can't unsee it.
				</h2>
				<div className="mb-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					<Testimonial
						quote="I forwarded one school email and it pulled out three deadlines I would've missed."
						name="Jamie"
						context="Mom of 3, Toronto"
						color="#D95F2B"
						initial="J"
					/>
					<Testimonial
						quote="My wife and I stopped texting 'did you see the email about swim team' six times a week."
						name="Marcus"
						context="Dad of 2, Austin"
						color="#3b82f6"
						initial="M"
					/>
					<Testimonial
						quote="I'm the family PM and I was exhausted. This is the first thing that actually helps."
						name="Priya"
						context="Parent of 2, Chicago"
						color="#E8A838"
						initial="P"
					/>
				</div>
				<div className="flex flex-wrap justify-center gap-8 sm:gap-12">
					<div className="text-center">
						<div className="font-mono text-2xl font-medium text-accent">
							2 min
						</div>
						<div className="mt-1 text-[13px] text-muted">to connect inbox</div>
					</div>
					<div className="text-center">
						<div className="font-mono text-2xl font-medium text-accent">0</div>
						<div className="mt-1 text-[13px] text-muted">
							new habits required
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
