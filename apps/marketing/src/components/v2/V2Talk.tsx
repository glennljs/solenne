import { IconAsk, IconTell } from "./icons";
import { revealDelay } from "./styleUtils";

const askExamples = [
	"What's due this week?",
	"What's assigned to me?",
	"What's overdue right now?",
	"Who's got pickup on Thursday?",
];

const tellExamples = [
	"Add pay school fees Friday",
	"Move dentist to Friday at 4",
	"Assign the field trip to Dad",
	"Mark the permission slip done",
];

export function V2Talk() {
	return (
		<section className="band" id="talk">
			<div className="wrap">
				<div className="band__head reveal">
					<p className="eyebrow">Two ways to talk to it</p>
					<h2>Ask it a question. Or tell it what to do.</h2>
					<p className="lead">
						No menus, no forms. Solenne understands plain language — the way you'd
						text your partner. It answers what it can see, and acts on what you
						ask.
					</p>
				</div>

				<div className="talk">
					<div className="panel reveal">
						<span className="panel__tag">
							<span className="ic">
								<IconAsk />
							</span>{" "}
							Ask
						</span>
						<h3>Answers from your shared plan</h3>
						<p>
							Get a straight answer about your family's week — pulled from the
							calendar, tasks, and people you already share. Nothing changes; it
							just tells you.
						</p>
						<div className="examples">
							{askExamples.map((ex) => (
								<div key={ex} className="ex">
									<span className="q">›</span> {ex}
								</div>
							))}
						</div>
					</div>

					<div className="panel panel--tell reveal" style={revealDelay(120)}>
						<span className="panel__tag">
							<span className="ic">
								<IconTell />
							</span>{" "}
							Tell
						</span>
						<h3>Plain words become real changes</h3>
						<p>
							Add, move, assign, finish, or delete — say it once and Solenne
							drafts the exact change for you to confirm.
						</p>
						<div className="examples">
							{tellExamples.map((ex) => (
								<div key={ex} className="ex ex--tell">
									<span className="q">+</span> {ex}
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
