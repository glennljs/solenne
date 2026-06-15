import { Check, Pencil, X } from "lucide-react";

/**
 * The trust beat as a dark typographic band — the same emotional device as
 * the home page's "1,247 words" section. The three pill buttons echo the
 * proposal card in the hero demo.
 */
export function V2Trust() {
	return (
		<section className="bg-espresso">
			<div
				className="relative overflow-hidden"
				style={{
					backgroundImage:
						"radial-gradient(40rem 24rem at 85% -10%, hsl(128 30% 45% / 0.28), transparent 60%), radial-gradient(34rem 24rem at 0% 110%, hsl(36 40% 50% / 0.14), transparent 60%)",
				}}
			>
				<div className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
					<div className="mx-auto max-w-3xl text-center">
						<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[hsl(128_30%_72%)]">
							An agent, not autopilot
						</p>
						<h2 className="mb-0 mt-5 text-[clamp(2.1rem,4.6vw,3.4rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[hsl(40_30%_96%)]">
							Nothing changes{" "}
							<em className="font-normal italic text-[hsl(128_32%_74%)]">
								without your okay.
							</em>
						</h2>
						<p className="mx-auto mb-0 mt-7 max-w-[52ch] text-base leading-relaxed text-[hsl(38_18%_74%)] md:text-lg">
							Every change Sol makes arrives as a draft first — the exact item,
							date, and person, waiting on you. The shared calendar only moves
							when you say so.
						</p>
						<div
							className="mt-8 inline-flex flex-wrap items-center justify-center gap-2"
							aria-hidden="true"
						>
							<span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-[0.8rem] font-semibold text-white">
								<Check className="h-3.5 w-3.5" /> Confirm
							</span>
							<span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(40_30%_96%/0.3)] px-4 py-2 text-[0.8rem] font-medium text-[hsl(40_30%_96%)]">
								<Pencil className="h-3.5 w-3.5" /> Edit
							</span>
							<span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(40_30%_96%/0.2)] px-4 py-2 text-[0.8rem] font-medium text-[hsl(38_18%_74%)]">
								<X className="h-3.5 w-3.5" /> Reject
							</span>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
