import { IconCheck, IconForward } from "./icons";
import { revealDelay } from "./styleUtils";

const features = [
	"Reads inside PDFs, flyers, and image attachments — not just the email body.",
	"Everything lands as a suggestion to review — never auto-added.",
	"Then just ask: “what came in from school this week?”",
];

const extracted = [
	{ tag: "event", label: "Event", text: "Picture Day", when: "Oct 17" },
	{ tag: "form", label: "Form", text: "Permission form due", when: "Oct 16" },
	{ tag: "payment", label: "Payment", text: "$12 museum fee", when: "from flyer" },
	{
		tag: "task",
		label: "Task",
		text: "Pack a lunch for the field trip",
		when: "Oct 25",
	},
];

export function V2Email() {
	return (
		<section className="band" id="email" style={{ paddingTop: 0 }}>
			<div className="wrap feature">
				<div className="feature__text reveal">
					<p className="eyebrow">Don't want to type it? Forward it.</p>
					<h2>
						Your inbox feeds the agent <em>automatically.</em>
					</h2>
					<p className="lead">
						Forward a school newsletter, a coach's update, even a PDF flyer or a
						screenshot to your private Solenne address. It reads the message and
						attachments, pulls out every date, fee, form, and to-do, and drops
						them into your plan.
					</p>
					<ul className="feature__list">
						{features.map((text) => (
							<li key={text}>
								<span className="tick">
									<IconCheck />
								</span>{" "}
								{text}
							</li>
						))}
					</ul>
				</div>

				<div className="mailcard reveal" style={revealDelay(120)}>
					<div className="mailcard__bar">
						<span className="mailcard__dots">
							<i style={{ background: "#C8BBAC" }} />
							<i style={{ background: "#BEAF9E" }} />
							<i style={{ background: "#B3A494" }} />
						</span>
						<span className="mailcard__from">
							<b>Lincoln Elementary</b> · Weekly Newsletter
						</span>
					</div>
					<div className="mailcard__body">
						<div className="fwd">
							<IconForward /> Forwarded to{" "}
							<span className="to">lee-family@solenne.app</span>
						</div>
						<div className="skel" style={{ width: "92%" }} />
						<div className="skel" style={{ width: "78%" }} />
						<div className="skel" style={{ width: "85%" }} />

						<div className="mailcard__divider">
							<span className="ck">
								<IconCheck />
							</span>
							<span>Solenne pulled out</span>
							<span className="ln" />
						</div>

						<div className="rows">
							{extracted.map((item) => (
								<div key={item.text} className="row">
									<span className={`tag tag--${item.tag}`}>{item.label}</span>
									<span className="label">{item.text}</span>
									<span className="when">{item.when}</span>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
