import { WaitlistForm } from "./WaitlistForm";

type FinalCTAProps = {
	waitlistEnabled: boolean;
};

export function FinalCTA({ waitlistEnabled }: FinalCTAProps) {
	return (
		<section
			id="waitlist"
			className="bg-light px-[5vw] pt-[clamp(48px,8vw,120px)] pb-[clamp(48px,8vw,120px)] text-center"
		>
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-6 sm:mb-10 font-display text-[clamp(24px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					Get in early.
				</h2>
				<WaitlistForm enabled={waitlistEnabled} />
			</div>
		</section>
	);
}
