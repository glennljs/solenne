import { appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";
import { ConversationDemo } from "./ConversationDemo";
import { IconArrow, IconLock, IconSparkle } from "./icons";
import { revealDelay } from "./styleUtils";

export function V2Hero() {
	return (
		<section className="hero">
			<div className="wrap hero__grid">
				<div className="hero__copy">
					<span className="pill reveal">
						<span className="pill__dot">
							<IconSparkle />
						</span>
						New — meet Sol, your family's AI assistant
					</span>
					<h1 className="reveal" style={revealDelay(80)}>
						The family assistant you can <em>just talk to.</em>
					</h1>
					<p className="lead reveal" style={revealDelay(160)}>
						Ask Sol what's due. Tell it to add the school fees and put them on Dad.
						Sol drafts every change and waits for your okay — and your inbox
						feeds it on its own.
					</p>
					<div className="hero__cta reveal" style={revealDelay(240)}>
						<a
							className="btn btn--primary btn--lg"
							href={appSignUpUrl()}
							onClick={() =>
								captureMarketingCtaClick({
									page: "v2",
									location: "hero_primary",
									target: "sign_up",
								})
							}
						>
							Get started free <IconArrow className="arrow" />
						</a>
						{/* TODO: point href at the real App Store listing once live */}
						<a
							className="appstore-badge"
							href="#"
							aria-label="Download Solenne on the App Store"
						>
							<img
								src="/appstore-badge.svg"
								alt="Download on the App Store"
								width={120}
								height={40}
							/>
						</a>
					</div>
					<p className="hero__fine reveal" style={revealDelay(320)}>
						<IconLock /> No credit card · Free while we're in early beta
					</p>
				</div>

				<ConversationDemo />
			</div>
		</section>
	);
}
