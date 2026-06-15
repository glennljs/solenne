type Cmd = { text: string; read?: boolean };

const rowA: Cmd[] = [
	{ text: "What's due this week?", read: true },
	{ text: "Move dentist to Friday" },
	{ text: "Assign the field trip to Dad" },
	{ text: "What's overdue?", read: true },
	{ text: "Add swim kit every Tuesday" },
	{ text: "Who's on pickup tomorrow?", read: true },
];

const rowB: Cmd[] = [
	{ text: "Mark the permission slip done" },
	{ text: "What's assigned to me?", read: true },
	{ text: "Reschedule soccer to 5pm" },
	{ text: "Add $20 for the bake sale" },
	{ text: "What's on Maya's week?", read: true },
	{ text: "Remind me Thursday night" },
];

function CmdSet({ cmds }: { cmds: Cmd[] }) {
	return (
		<>
			{cmds.map((cmd) => (
				<span
					key={cmd.text}
					className={`whitespace-nowrap rounded-full border px-4 py-2 font-mono text-[0.78rem] shadow-sm ${
						cmd.read
							? "border-sage/30 bg-sage-light/50 text-sage-dark"
							: "border-oat bg-surface text-espresso-75"
					}`}
				>
					{cmd.text}
				</span>
			))}
		</>
	);
}

/**
 * Two counter-scrolling rows of real Sol utterances. Each row renders its
 * set twice and the marquee keyframe slides it by half its width for a
 * seamless loop. Decorative only — the same examples appear as crawlable
 * text in the Ask & Tell section.
 */
export function V2Ticker() {
	return (
		<section aria-hidden="true" className="overflow-hidden pb-6 pt-2 md:pb-10">
			<p className="m-0 text-center font-mono text-[0.65rem] uppercase tracking-[0.18em] text-espresso-50">
				Things families say to Sol
			</p>
			<div className="mt-5 flex flex-col gap-3 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
				<div className="flex w-max gap-3 pr-3 animate-marquee motion-reduce:animate-none">
					<CmdSet cmds={rowA} />
					<CmdSet cmds={rowA} />
				</div>
				<div className="flex w-max gap-3 pr-3 animate-marquee [animation-direction:reverse] [animation-duration:60s] motion-reduce:animate-none">
					<CmdSet cmds={rowB} />
					<CmdSet cmds={rowB} />
				</div>
			</div>
		</section>
	);
}
