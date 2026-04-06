import { useMutation, useQuery } from "convex/react";
import { useCallback, useRef, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { useHookVariant } from "../hooks/useHookVariant";
import {
	captureWaitlistJoinFailed,
	captureWaitlistJoined,
} from "../posthog";
import { HeroAnimation } from "./HeroAnimation";

type HeroProps = {
	waitlistEnabled: boolean;
};

export function Hero({ waitlistEnabled }: HeroProps) {
	const hook = useHookVariant();

	return (
		<section className="relative flex min-h-0 items-center overflow-hidden bg-light px-[5vw] pt-24 pb-16 sm:min-h-dvh sm:pt-32 sm:pb-20">
			<div className="mx-auto grid w-full max-w-[1200px] items-center gap-10 sm:gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
				<div>
					<div className="mb-6 sm:mb-8 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/8 px-3 py-1.5 font-mono text-[11px] sm:text-xs font-medium uppercase tracking-widest text-accent">
						<span className="size-1.5 animate-[pulse_2s_ease-in-out_infinite] rounded-full bg-accent" />
						Early Access · Waitlist Open
					</div>
					<h1 className="mb-5 sm:mb-7 font-display text-[clamp(32px,6vw,84px)] font-extrabold leading-[1.05] tracking-tighter text-text-on-light">
						{hook.headline}
					</h1>
					<p className="mb-8 sm:mb-10 max-w-md text-base sm:text-lg leading-relaxed text-body-text">
						{hook.subline}
					</p>
					{waitlistEnabled ? (
						<HeroWaitlistForm />
					) : (
						<div className="flex flex-col items-start gap-3 sm:gap-4">
							<a
								href="#waitlist"
								className="rounded-lg bg-accent px-8 py-4 font-display text-base font-semibold text-white shadow-[0_2px_12px_rgba(217,95,43,0.25)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_4px_20px_rgba(217,95,43,0.35)] sm:text-lg sm:px-12 sm:py-5"
							>
								Join the Waitlist
							</a>
							<span className="text-[13px] text-muted/60">
								No credit card. No app to download yet. Just your spot.
							</span>
						</div>
					)}
				</div>
				<HeroAnimation />
			</div>
		</section>
	);
}

function HeroWaitlistForm() {
	const hook = useHookVariant();
	const hookVariant = hook.id;
	const joinWaitlist = useMutation(api.waitlist.joinWaitlist);
	const waitlistCount = useQuery(api.waitlist.getWaitlistCount);
	const [email, setEmail] = useState("");
	const [submitted, setSubmitted] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [statusMessage, setStatusMessage] = useState(
		"We'll reach out when access opens.",
	);
	const inputRef = useRef<HTMLInputElement>(null);

	const handleSubmit = useCallback(
		async (e: React.FormEvent) => {
			e.preventDefault();
			if (!email || loading) return;

			setError(null);
			setLoading(true);

			try {
				const result = await joinWaitlist({ email, hookVariant });
				if (!result.joined) {
					captureWaitlistJoinFailed({
						hookVariant,
						reason: result.message,
					});
					setError(result.message);
					inputRef.current?.focus();
					return;
				}

				captureWaitlistJoined({ email, hookVariant });
				setStatusMessage(result.message);
				setSubmitted(true);
			} catch (submitError) {
				const reason =
					submitError instanceof Error
						? submitError.message
						: "Something went wrong. Please try again.";
				captureWaitlistJoinFailed({
					hookVariant,
					reason,
				});
				setError(reason);
				inputRef.current?.focus();
			} finally {
				setLoading(false);
			}
		},
		[email, hookVariant, joinWaitlist, loading],
	);

	if (submitted) {
		return (
			<div>
				<div className="mb-2 font-display text-2xl font-extrabold text-accent">
					You're in.
				</div>
				<p className="text-base text-body-text">{statusMessage}</p>
			</div>
		);
	}

	return (
		<div>
			<form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
				<input
					ref={inputRef}
					type="email"
					className="min-h-14 w-full rounded-xl border-2 border-card-border bg-white px-5 py-4 text-base text-text-on-light outline-none transition-colors placeholder:text-muted focus:border-accent sm:flex-1 sm:w-auto"
					placeholder="your@email.com"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					required
					aria-label="Email address"
				/>
				<button
					type="submit"
					className="min-h-14 whitespace-nowrap rounded-xl bg-accent px-8 py-4 font-display text-base font-semibold text-white shadow-[0_2px_12px_rgba(217,95,43,0.25)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_4px_20px_rgba(217,95,43,0.35)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 sm:px-10"
					disabled={loading}
				>
					{loading ? "Joining..." : "Claim My Spot"}
				</button>
			</form>
			{error ? (
				<p className="mt-3 rounded-lg border border-[#dc2626]/15 bg-[#dc2626]/6 px-4 py-3 text-sm text-[#b42318]">
					{error}
				</p>
			) : null}
			<div className="mt-4 flex flex-col gap-1.5">
				<span className="text-[13px] text-muted/60">
					No credit card. No app to download yet. Just your spot.
				</span>
				{waitlistCount != null ? (
					<span className="text-[13px] font-medium text-accent/80">
						{waitlistCount + 50} families on the waitlist
					</span>
				) : null}
			</div>
		</div>
	);
}
