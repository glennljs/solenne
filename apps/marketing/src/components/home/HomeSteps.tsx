import { Bell, Check, CornerUpRight } from "lucide-react";
import type { ReactNode } from "react";

/**
 * How it works as three typographic columns — hairline rules and serif
 * numerals instead of icon cards. Each step ends with one small, concrete
 * artifact rather than an illustration.
 */

type Step = {
	numeral: string;
	title: string;
	body: string;
	artifact: ReactNode;
};

const steps: Step[] = [
	{
		numeral: "1",
		title: "Forward it",
		body: "Send any school or activity email to your household's Solenne address — attachments and all.",
		artifact: (
			<div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-oat bg-surface px-3 py-2 shadow-sm">
				<CornerUpRight
					className="h-3.5 w-3.5 shrink-0 text-sage"
					aria-hidden="true"
				/>
				<span className="truncate font-mono text-xs text-sage-dark">
					lee-family@solenne.app
				</span>
			</div>
		),
	},
	{
		numeral: "2",
		title: "Approve it",
		body: "Solenne pulls out every date, form, fee, and to-do. Each one waits for your one-tap okay — nothing lands without you.",
		artifact: (
			<div className="inline-flex max-w-full items-center gap-3 rounded-lg border border-oat bg-surface px-3 py-2 shadow-sm">
				<span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage">
					<Check
						className="h-3 w-3 text-white"
						strokeWidth={3}
						aria-hidden="true"
					/>
				</span>
				<span className="truncate text-xs font-medium text-espresso">
					Permission form
				</span>
				<span className="shrink-0 text-[0.7rem] text-espresso-50">Oct 16</span>
			</div>
		),
	},
	{
		numeral: "3",
		title: "We remember it",
		body: "It's on the shared calendar on every phone, with a reminder before it's due. You're allowed to let it go.",
		artifact: (
			<div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-oat bg-surface px-3 py-2 shadow-sm">
				<Bell className="h-3.5 w-3.5 shrink-0 text-sage" aria-hidden="true" />
				<span className="truncate text-xs text-espresso-75">
					<span className="font-medium text-espresso">Form due tomorrow</span>
					{" · "}reminding the whole house
				</span>
			</div>
		),
	},
];

export function HomeSteps() {
	return (
		<section id="how-it-works" className="scroll-mt-16">
			<div className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
				<div className="max-w-2xl">
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						How it works
					</p>
					<h2 className="mb-0 mt-4 text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
						Three moves, and it&rsquo;s off your mind.
					</h2>
				</div>

				<div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-8">
					{steps.map((step) => (
						<div
							key={step.numeral}
							className="flex flex-col border-t border-oat pt-6"
						>
							<span
								className="font-display text-4xl font-light italic leading-none text-sage/60"
								aria-hidden="true"
							>
								{step.numeral}
							</span>
							<h3 className="mb-0 mt-4 font-display text-xl font-medium tracking-tight text-espresso md:text-2xl">
								{step.title}
							</h3>
							<p className="mb-6 mt-2.5 max-w-[38ch] text-[0.95rem] leading-relaxed text-espresso-50">
								{step.body}
							</p>
							<div className="mt-auto">{step.artifact}</div>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
