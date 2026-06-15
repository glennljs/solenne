/**
 * The core promise, as two typographic columns in the home page's idiom:
 * hairline rules, serif headings, and example utterances as mono chat rows.
 */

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

type Panel = {
	tag: string;
	title: string;
	body: string;
	prefix: string;
	examples: string[];
};

const panels: Panel[] = [
	{
		tag: "Ask",
		title: "A straight answer about your week",
		body: "Pulled from the calendar, tasks, and people you already share. Nothing changes — it just tells you.",
		prefix: "›",
		examples: askExamples,
	},
	{
		tag: "Tell",
		title: "Plain words become real changes",
		body: "Add, move, assign, finish — say it once and Sol drafts the exact change for you to confirm.",
		prefix: "+",
		examples: tellExamples,
	},
];

export function V2Talk() {
	return (
		<section id="talk" className="scroll-mt-16">
			<div className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
				<div className="max-w-2xl">
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						Two ways to talk to it
					</p>
					<h2 className="mb-0 mt-4 text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
						Ask it anything.{" "}
						<em className="font-normal italic text-sage-dark">
							Tell it everything.
						</em>
					</h2>
					<p className="mb-0 mt-4 max-w-[52ch] text-base leading-relaxed text-espresso-50">
						No menus, no forms. Sol understands the way you&rsquo;d text your
						partner.
					</p>
				</div>

				<div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-2 md:gap-8">
					{panels.map((panel) => (
						<div key={panel.tag} className="border-t border-oat pt-6">
							<span className="inline-flex rounded-full bg-sage-light px-2.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-sage-dark">
								{panel.tag}
							</span>
							<h3 className="mb-0 mt-4 font-display text-xl font-medium tracking-tight text-espresso md:text-2xl">
								{panel.title}
							</h3>
							<p className="mb-0 mt-2.5 max-w-[44ch] text-[0.95rem] leading-relaxed text-espresso-50">
								{panel.body}
							</p>
							<div className="mt-5 flex flex-col gap-2">
								{panel.examples.map((example) => (
									<div
										key={example}
										className="flex items-baseline gap-2.5 rounded-lg border border-oat-light bg-surface px-3.5 py-2 font-mono text-[0.82rem] text-espresso-75 shadow-sm"
									>
										<span
											className="shrink-0 font-semibold text-sage"
											aria-hidden="true"
										>
											{panel.prefix}
										</span>
										{example}
									</div>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
