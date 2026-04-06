import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useHookVariant } from "../hooks/useHookVariant";
import { WaitlistForm } from "./WaitlistForm";

type FinalCTAProps = {
	waitlistEnabled: boolean;
};

export function FinalCTA({ waitlistEnabled }: FinalCTAProps) {
	const hook = useHookVariant();

	return (
		<section
			id="waitlist"
			className="bg-light px-[5vw] pt-[clamp(48px,8vw,120px)] pb-[clamp(48px,8vw,120px)] text-center"
		>
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-4 font-display text-[clamp(24px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					{hook.ctaHeadline}
				</h2>
				<p className="mb-8 sm:mb-10 mx-auto max-w-md text-base sm:text-lg leading-relaxed text-body-text">
					Join the waitlist. Free during early access — we'll reach out when
					your spot is ready.
				</p>
				<WaitlistForm enabled={waitlistEnabled} />
				{waitlistEnabled ? <WaitlistCount /> : null}
			</div>
		</section>
	);
}

function WaitlistCount() {
	const waitlistCount = useQuery(api.waitlist.getWaitlistCount);
	if (waitlistCount == null) return null;
	return (
		<p className="mt-6 text-[13px] font-medium text-accent/80">
			{waitlistCount + 50} families on the waitlist
		</p>
	);
}
