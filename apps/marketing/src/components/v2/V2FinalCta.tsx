import { appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";
import { IconArrow } from "./icons";

export function V2FinalCta() {
	return (
		<section className="final">
			<div className="wrap reveal">
				<h2>
					Hand off the <em>mental load.</em>
				</h2>
				<p className="lead">
					Stop being your family's calendar, dispatcher, and database. Talk to one
					instead — and let your inbox top it up while you sleep.
				</p>
				<div className="final__cta">
					<a
						className="btn btn--primary btn--lg"
						href={appSignUpUrl()}
						onClick={() =>
							captureMarketingCtaClick({
								page: "v2",
								location: "final_cta",
								target: "sign_up",
							})
						}
					>
						Get started free <IconArrow className="arrow" />
					</a>
					<a className="btn btn--ghost btn--lg" href="#top">
						Back to top
					</a>
				</div>
				<p className="final__fine">
					Free during early beta · No credit card · Set-up takes a few minutes
				</p>
			</div>
		</section>
	);
}
