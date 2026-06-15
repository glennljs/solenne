import { Check, Lock, Pencil, X } from "lucide-react";

/**
 * Sol, the assistant — one quiet vignette instead of a feature list. The
 * proposal card (show the change, wait for the okay) is the differentiator,
 * so it's the whole visual.
 */

const examples = [
	"What's due this week?",
	"Add: pay school fees Friday",
	"Put the supply fee on Dad",
	"What's assigned to me?",
];

function ProposalVignette() {
	return (
		<div className="rounded-xl border border-oat bg-surface p-4 shadow-lg sm:p-5">
			{/* You */}
			<div className="flex justify-end">
				<p className="m-0 max-w-[80%] rounded-2xl rounded-br-md bg-sage px-4 py-2.5 text-sm leading-snug text-white">
					Move the dentist to Friday
				</p>
			</div>

			{/* Sol's proposal */}
			<div className="mt-3 flex justify-start">
				<div className="w-full max-w-[90%] overflow-hidden rounded-xl border border-sage-light bg-cream">
					<div className="border-b border-oat-light bg-sage-light/40 px-3.5 py-2">
						<p className="m-0 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-sage-dark">
							Sol proposes &middot; Edit item
						</p>
					</div>
					<div className="px-3.5 py-3">
						<p className="m-0 text-sm font-medium text-espresso">
							Dentist — Maya
						</p>
						<p className="m-0 mt-1 text-xs text-espresso-50">
							<span className="line-through">Thu, Oct 24 · 3:30 PM</span>
							<span className="mx-1.5 text-stone" aria-hidden="true">
								&rarr;
							</span>
							<span className="font-medium text-sage-dark">
								Fri, Oct 25 · 3:30 PM
							</span>
						</p>
					</div>
					<div className="flex items-center gap-2 px-3.5 pb-3">
						<span className="inline-flex items-center gap-1 rounded-full bg-sage px-3 py-1 text-[0.72rem] font-semibold text-white">
							<Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
							Confirm
						</span>
						<span className="inline-flex items-center gap-1 rounded-full bg-oat-light px-3 py-1 text-[0.72rem] font-semibold text-espresso-75">
							<Pencil className="h-3 w-3" aria-hidden="true" />
							Edit
						</span>
						<span className="ml-auto inline-flex items-center gap-1 text-[0.72rem] font-semibold text-espresso-50">
							<X className="h-3 w-3" aria-hidden="true" />
							Reject
						</span>
					</div>
				</div>
			</div>

			<p className="m-0 mt-4 flex items-center justify-center gap-1.5 text-xs text-espresso-50">
				<Lock className="h-3 w-3 text-sage" aria-hidden="true" />
				Sol always shows the change before it&rsquo;s saved.
			</p>
		</div>
	);
}

export function MeetSol() {
	return (
		<section className="border-y border-oat bg-oat-light/40">
			<div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-6 py-20 md:px-8 md:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
				<div>
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						Meet Sol
					</p>
					<h2 className="mb-0 mt-4 max-w-[20ch] text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
						For everything else,{" "}
						<em className="font-normal italic text-sage-dark">just say it.</em>
					</h2>
					<p className="mb-0 mt-5 max-w-[46ch] text-base leading-relaxed text-espresso-50">
						Sol is the assistant inside Solenne. Ask what&rsquo;s due, hand
						things off, reschedule in a sentence. It drafts the change, shows
						you first, and saves nothing without your okay.
					</p>
					<ul className="m-0 mt-7 flex max-w-md list-none flex-wrap gap-2 p-0">
						{examples.map((example) => (
							<li
								key={example}
								className="rounded-full border border-oat bg-surface px-3.5 py-1.5 font-mono text-[0.78rem] text-espresso-75"
							>
								{example}
							</li>
						))}
					</ul>
				</div>

				<ProposalVignette />
			</div>
		</section>
	);
}
