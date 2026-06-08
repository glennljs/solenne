import { IconCheck } from "./icons";
import { revealDelay } from "./styleUtils";

const planRows = [
	{ tag: "form", label: "Form", text: "Permission form due", who: "mom", whoLabel: "Mom" },
	{ tag: "payment", label: "Payment", text: "$10 supply fee", who: "dad", whoLabel: "Dad" },
	{ tag: "event", label: "Event", text: "Picture day outfit", who: "both", whoLabel: "Both" },
	{ tag: "deadline", label: "Deadline", text: "Volunteer sign-up", who: "mom", whoLabel: "Mom" },
] as const;

const benefits = [
	"Assign any item to anyone in the household — out loud or by tap.",
	"Reminders nudge the right person before the deadline hits.",
	"No more “I thought you were doing that.”",
];

export function V2Family() {
	return (
		<section className="band" id="family" style={{ paddingTop: 0 }}>
			<div className="wrap family">
				<div className="plansheet reveal">
					<div className="plansheet__h">
						<b>This week · shared</b>
						<span className="seats">
							<span className="seat" style={{ background: "var(--sage)" }}>
								M
							</span>
							<span className="seat" style={{ background: "var(--type-form)" }}>
								D
							</span>
							<span className="seat" style={{ background: "var(--type-task)" }}>
								K
							</span>
						</span>
					</div>
					{planRows.map((row) => (
						<div key={row.text} className="planrow">
							<span className={`tag tag--${row.tag}`}>{row.label}</span>
							<span className="label">{row.text}</span>
							<span className={`who who--${row.who}`}>{row.whoLabel}</span>
						</div>
					))}
				</div>

				<div className="family__text reveal" style={revealDelay(120)}>
					<p className="eyebrow">Built for the whole household</p>
					<h2>
						One plan. <em>Every phone.</em>
					</h2>
					<p className="lead">
						Invite your partner, a coparent, grandparents, or a sitter. Everyone
						gets their own login and sees the same calendar — so the handoff is
						built in. Just tell Solenne “put the permission slip on Mom,” and it's
						on Mom's phone.
					</p>
					<ul className="feature__list">
						{benefits.map((text) => (
							<li key={text}>
								<span className="tick">
									<IconCheck />
								</span>{" "}
								{text}
							</li>
						))}
					</ul>
				</div>
			</div>
		</section>
	);
}
