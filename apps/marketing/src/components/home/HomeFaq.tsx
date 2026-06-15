import { ArrowRight, Plus } from "lucide-react";
import { marketingFaqs } from "@/content/marketingFaqs";

/**
 * FAQ as an editorial index: hairline rules, serif questions, no boxes.
 * Keeps native <details>/<summary> so the copy stays crawlable and in sync
 * with the FAQPage JSON-LD built from the same `marketingFaqs` source.
 */
export function HomeFaq() {
	return (
		<section id="faq" className="scroll-mt-16">
			<div className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
				<div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
					<div>
						<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
							FAQ
						</p>
						<h2 className="mb-0 mt-4 text-[clamp(1.9rem,3.6vw,2.6rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
							Questions, answered.
						</h2>
						<p className="mb-0 mt-4 text-sm leading-relaxed text-espresso-50">
							Anything else,{" "}
							<a
								href="mailto:support@solenne.life"
								className="text-espresso-75 underline decoration-oat decoration-2 underline-offset-4 transition-colors hover:decoration-sage"
							>
								ask a human
							</a>
							.
						</p>
					</div>

					<div className="border-t border-oat">
						{marketingFaqs.map((faq) => (
							<details key={faq.id} className="group border-b border-oat">
								<summary className="flex cursor-pointer list-none items-baseline justify-between gap-6 py-5 text-left [&::-webkit-details-marker]:hidden">
									<span className="font-display text-lg font-medium tracking-tight text-espresso">
										{faq.question}
									</span>
									<Plus
										className="h-4 w-4 shrink-0 translate-y-0.5 text-stone transition-transform duration-200 group-open:rotate-45 group-open:text-sage"
										aria-hidden="true"
									/>
								</summary>
								<div className="pb-6 pr-10">
									<p className="m-0 max-w-[62ch] text-[0.95rem] leading-relaxed text-espresso-50">
										{faq.answer}
									</p>
									{"link" in faq && faq.link && (
										<a
											href={faq.link.href}
											className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-sage no-underline hover:text-sage-dark"
										>
											{faq.link.label}
											<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
										</a>
									)}
								</div>
							</details>
						))}
					</div>
				</div>
			</div>
		</section>
	);
}
