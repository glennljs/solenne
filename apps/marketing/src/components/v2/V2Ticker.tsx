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
		<div className="marquee__set">
			{cmds.map((cmd, i) => (
				<span key={i} className={cmd.read ? "cmd cmd--read" : "cmd"}>
					{cmd.text}
				</span>
			))}
		</div>
	);
}

export function V2Ticker() {
	return (
		<section className="ticker" aria-hidden="true">
			<p className="ticker__label">Things people say to Solenne</p>
			<div className="marquee marquee--a">
				<CmdSet cmds={rowA} />
				<CmdSet cmds={rowA} />
			</div>
			<div className="marquee marquee--b">
				<CmdSet cmds={rowB} />
				<CmdSet cmds={rowB} />
			</div>
		</section>
	);
}
