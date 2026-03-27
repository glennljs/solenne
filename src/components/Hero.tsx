import { HeroAnimation } from "./HeroAnimation";

export function Hero() {
	return (
		<section className="relative flex min-h-dvh items-center overflow-hidden bg-light px-[5vw] pt-24 pb-16 sm:pt-32 sm:pb-20">
			<div className="mx-auto grid w-full max-w-[1200px] items-center gap-10 sm:gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
				<div>
					<div className="mb-6 sm:mb-8 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/8 px-3 py-1.5 font-mono text-[11px] sm:text-xs font-medium uppercase tracking-widest text-accent">
						<span className="size-1.5 animate-[pulse_2s_ease-in-out_infinite] rounded-full bg-accent" />
						Early Access · Waitlist Open
					</div>
					<h1 className="mb-5 sm:mb-7 font-display text-[clamp(32px,6vw,84px)] font-extrabold leading-[1.05] tracking-tighter text-text-on-light">
						<span className="block">Your family's schedule,</span>
						<span className="block">clear at a glance.</span>
					</h1>
					<p className="mb-8 sm:mb-10 max-w-md text-base sm:text-lg leading-relaxed text-body-text">
						Solenne reads your family's emails, group chats, and activity
						updates — and builds a shared calendar with every task assigned
						to the right person. Every morning, a digest of your family's day.
					</p>
					<div className="flex flex-col items-start gap-3 sm:gap-4">
						<a
							href="#waitlist"
							className="rounded-lg bg-accent px-8 py-4 font-display text-base font-semibold text-white shadow-[0_2px_12px_rgba(217,95,43,0.25)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_4px_20px_rgba(217,95,43,0.35)] sm:text-lg sm:px-12 sm:py-5"
						>
							Join the Waitlist
						</a>
						<a
							href="#how-it-works"
							className="text-sm text-muted transition-colors hover:text-text-on-light"
						>
							See how it works ↓
						</a>
						<span className="text-[13px] text-muted/60">
							No credit card. No app to download yet. Just your spot.
						</span>
					</div>
				</div>
				<HeroAnimation />
			</div>
		</section>
	);
}
