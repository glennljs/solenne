import { ArrowRight, Lock } from "lucide-react";
import { appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";
import { ConversationDemo } from "./ConversationDemo";

export function V2Hero() {
	return (
		<section className="relative overflow-hidden">
			<div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-6 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
				<div className="animate-slide-up">
					<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
						Meet Sol — your family&rsquo;s assistant
					</p>
					<h1 className="mb-0 mt-4 max-w-[16ch] text-[clamp(2.6rem,5.4vw,4.1rem)] font-medium leading-[1.04] tracking-[-0.025em]">
						The family assistant you can{" "}
						<em className="font-normal italic text-sage-dark">
							just talk to.
						</em>
					</h1>
					<p className="mb-0 mt-5 max-w-[42ch] text-base leading-relaxed text-espresso-50 md:text-lg">
						Ask what&rsquo;s slipping. Say what to add and who&rsquo;s on it.
						Sol drafts the change, waits for your okay, and it&rsquo;s on every
						phone in the house.
					</p>
					<div className="mt-8 flex flex-wrap items-center gap-4">
						<a
							href={appSignUpUrl()}
							onClick={() =>
								captureMarketingCtaClick({
									page: "v2",
									location: "hero_primary",
									target: "sign_up",
								})
							}
							className="group inline-flex items-center gap-2 rounded-xl bg-sage px-6 py-3 text-base font-medium text-white no-underline shadow-md transition-all hover:bg-sage-dark hover:shadow-lg"
						>
							Get started free
							<ArrowRight
								className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</a>
						{/* TODO: point href at the real App Store listing once live */}
						<a
							href="#"
							aria-label="Download Solenne on the App Store"
							className="inline-flex opacity-90 transition-opacity hover:opacity-100"
						>
							<img
								src="/appstore-badge.svg"
								alt="Download on the App Store"
								width={120}
								height={40}
							/>
						</a>
					</div>
					<p className="mb-0 mt-4 inline-flex items-center gap-1.5 text-xs text-espresso-50">
						<Lock className="h-3 w-3" aria-hidden="true" />
						Free while we&rsquo;re in early beta &middot; No credit card
					</p>
				</div>

				<div className="animate-slide-up" style={{ animationDelay: "150ms" }}>
					<ConversationDemo />
				</div>
			</div>
		</section>
	);
}
