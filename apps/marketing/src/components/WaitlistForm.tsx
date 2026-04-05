import { useMutation } from "convex/react";
import { useCallback, useRef, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { useHookVariant } from "../hooks/useHookVariant";
import {
	captureWaitlistJoinFailed,
	captureWaitlistJoined,
} from "../posthog";

type WaitlistFormProps = {
	enabled: boolean;
};

export function WaitlistForm({ enabled }: WaitlistFormProps) {
	if (!enabled) {
		return <WaitlistFormUnavailable />;
	}

	return <EnabledWaitlistForm />;
}

function EnabledWaitlistForm() {
	const hook = useHookVariant();
	const hookVariant = hook.id;
	const joinWaitlist = useMutation(api.waitlist.joinWaitlist);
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
				setError(
					submitError instanceof Error
						? submitError.message
						: "Something went wrong. Please try again.",
				);
				inputRef.current?.focus();
			} finally {
				setLoading(false);
			}
		},
		[email, hookVariant, joinWaitlist, loading],
	);

	if (submitted) {
		return (
			<div className="mx-auto max-w-md text-center">
				<div className="mb-2 font-display text-5xl font-extrabold text-accent">
					You're in.
				</div>
				<p className="mb-8 text-base text-body-text">{statusMessage}</p>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-md">
			<form onSubmit={handleSubmit}>
				<div className="mb-4 flex flex-col gap-3 sm:flex-row">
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
						className="min-h-14 whitespace-nowrap rounded-xl bg-accent px-8 py-4 font-display text-base font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 sm:px-10"
						disabled={loading}
					>
						{loading ? "Joining..." : "Claim My Spot"}
					</button>
				</div>
				{error ? (
					<p className="rounded-lg border border-[#dc2626]/15 bg-[#dc2626]/6 px-4 py-3 text-sm text-[#b42318]">
						{error}
					</p>
				) : null}
			</form>
			<p className="mt-4 text-center text-[13px] leading-relaxed text-muted">
				This email is only used to hold your waitlist spot and contact you about
				access. We won't use it for marketing or sell it.
			</p>
		</div>
	);
}

function WaitlistFormUnavailable() {
	return (
		<div className="mx-auto max-w-md">
			<div className="rounded-2xl border border-card-border bg-white px-6 py-5 text-left shadow-[0_10px_32px_rgba(0,0,0,0.03)]">
				<p className="font-display text-lg font-bold text-text-on-light">
					Waitlist signup is temporarily unavailable.
				</p>
				<p className="mt-2 text-sm leading-relaxed text-body-text">
					The page is live, but the signup backend is not configured in this
					deployment yet.
				</p>
				<p className="mt-4 text-sm leading-relaxed text-body-text">
					To join manually, email{" "}
					<a
						href="mailto:solenneapp@gmail.com?subject=Solenne%20Waitlist"
						className="text-accent underline decoration-accent/30 underline-offset-4"
					>
						solenneapp@gmail.com
					</a>
					.
				</p>
			</div>
		</div>
	);
}
