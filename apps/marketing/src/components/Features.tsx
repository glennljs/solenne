export function Features() {
	const features = [
		{
			icon: (
				<svg
					className="mb-5 size-10 text-accent"
					viewBox="0 0 40 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					role="img"
					aria-label="Calendar icon"
				>
					<rect x="6" y="8" width="28" height="24" rx="3" />
					<path d="M6 16h28M14 8v-3M26 8v-3M14 22h6M14 28h10" />
				</svg>
			),
			title: '"The Friday deadline you almost missed"',
			desc: "The permission slip was on page 3 of the school newsletter. Solenne pulled it out, created a task, and reminded you Thursday morning.",
			pill: "Forms & Deadlines",
		},
		{
			icon: (
				<svg
					className="mb-5 size-10 text-accent"
					viewBox="0 0 40 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					role="img"
					aria-label="Clock icon"
				>
					<path d="M20 8v12l8 4" />
					<circle cx="20" cy="20" r="14" />
					<path d="M30 30l4 4" strokeLinecap="round" />
				</svg>
			),
			title: '"The pickup that changed at 2pm"',
			desc: "The coach emailed an update. Solenne flagged the conflict, updated the calendar, and pinged your partner.",
			pill: "Change Detection",
		},
		{
			icon: (
				<svg
					className="mb-5 size-10 text-accent"
					viewBox="0 0 40 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					role="img"
					aria-label="Checklist icon"
				>
					<path d="M8 12h24M8 20h24M8 28h16" />
					<circle cx="32" cy="28" r="4" />
					<path d="M30 28l1.5 1.5 3-3" />
				</svg>
			),
			title: '"The week you didn\'t have to rebuild"',
			desc: "Monday started with a clear household plan. Tasks assigned. Reminders set. Nothing to copy, nothing to cross-reference.",
			pill: "Shared Household Plan",
		},
	];

	return (
		<section className="bg-light px-[5vw] py-[clamp(64px,10vw,160px)]">
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-10 sm:mb-18 text-center font-display text-[clamp(24px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					The stuff that falls through the cracks. Until now.
				</h2>
				<div className="grid gap-4 sm:gap-7 sm:grid-cols-2 lg:grid-cols-3">
					{features.map((f) => (
						<div
							key={f.pill}
							className="rounded-xl border border-card-border bg-card-bg p-5 sm:p-7 transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_32px_rgba(0,0,0,0.06)]"
						>
							{f.icon}
							<h3 className="mb-2 sm:mb-3 font-display text-base sm:text-lg font-bold leading-snug text-text-on-light">
								{f.title}
							</h3>
							<p className="mb-3 sm:mb-4 text-sm sm:text-[15px] leading-relaxed text-body-text">
								{f.desc}
							</p>
							<span className="inline-block rounded-full bg-accent/8 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-accent">
								{f.pill}
							</span>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
