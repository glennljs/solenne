import { ArrowRight } from "lucide-react";
import { appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";

export function V2FinalCta() {
	return (
		<section id="get-started">
			<div className="mx-auto w-full max-w-[1180px] px-6 pb-4 pt-20 text-center md:px-8 md:pt-28">
				<h2 className="mx-auto mb-0 max-w-[18ch] text-[clamp(2.1rem,4.6vw,3.4rem)] font-medium leading-[1.08] tracking-[-0.02em] text-espresso">
					Stop being the family database.{" "}
					<em className="font-normal italic text-sage-dark">
						Just ask it.
					</em>
				</h2>
				<p className="mx-auto mb-0 mt-5 max-w-md text-base leading-relaxed text-espresso-50 md:text-lg">
					Say one thing to Sol. See what comes back.
				</p>
				<div className="mt-8">
					<a
						href={appSignUpUrl()}
						onClick={() =>
							captureMarketingCtaClick({
								page: "v2",
								location: "final_cta",
								target: "sign_up",
							})
						}
						className="group inline-flex items-center gap-2 rounded-xl bg-sage px-7 py-3.5 text-base font-medium text-white no-underline shadow-md transition-all hover:bg-sage-dark hover:shadow-lg"
					>
						Get started free
						<ArrowRight
							className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
							aria-hidden="true"
						/>
					</a>
				</div>
				<p className="mb-0 mt-4 text-xs text-espresso-50">
					Free during early beta &middot; No credit card &middot; Set-up takes
					a few minutes
				</p>
			</div>
		</section>
	);
}
