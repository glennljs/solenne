import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { Star, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery } from "@/lib/convexQuery";
import { log } from "@/lib/logger";

export function BetaFeedbackToast() {
	const prompt = useConvexQuery(api.betaFeedback.getBetaFeedbackPrompt);
	const submitFeedback = useMutation(api.betaFeedback.submitBetaFeedback);
	const dismissPrompt = useMutation(api.betaFeedback.dismissBetaFeedbackPrompt);

	const [closed, setClosed] = useState(false);
	const [rating, setRating] = useState<number | null>(null);
	const [hoverRating, setHoverRating] = useState<number | null>(null);
	const [comment, setComment] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [submitted, setSubmitted] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const shownTrackedRef = useRef(false);

	const visible = prompt?.shouldShow === true && !closed;

	useEffect(() => {
		if (visible && !shownTrackedRef.current) {
			shownTrackedRef.current = true;
			trackEvent("beta_feedback_prompt_shown");
		}
	}, [visible]);

	if (!visible) return null;

	if (submitted) {
		return (
			<div className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border border-oat bg-surface px-4 py-3 shadow-lg">
				<p className="m-0 text-sm font-medium text-espresso">
					Thanks — I read every response personally.
				</p>
			</div>
		);
	}

	const handleDismiss = async (reason: "snoozed" | "closed") => {
		setClosed(true);
		trackEvent("beta_feedback_prompt_dismissed", { reason });
		try {
			await dismissPrompt({});
		} catch (err) {
			log.error("Dismiss beta feedback prompt failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		}
	};

	const handleSubmit = async () => {
		if (submitting || rating === null) return;
		setSubmitting(true);
		setError(null);
		const trimmed = comment.trim();
		try {
			await submitFeedback({
				rating,
				comment: trimmed.length > 0 ? trimmed : undefined,
			});
			trackEvent("beta_feedback_submitted", {
				rating,
				hasComment: trimmed.length > 0,
			});
			setSubmitted(true);
			window.setTimeout(() => setClosed(true), 2400);
		} catch (err) {
			log.error("Submit beta feedback failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setError("Couldn't send feedback. Try again.");
		} finally {
			setSubmitting(false);
		}
	};

	const display = hoverRating ?? rating ?? 0;

	return (
		<div className="fixed right-4 bottom-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-oat bg-surface p-4 shadow-lg">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="m-0 text-sm font-semibold text-espresso">
						How's your beta experience so far?
					</p>
					<p className="m-0 mt-1 text-xs text-espresso-50">
						A quick rating + anything you'd like to share. I read every response
						personally.
					</p>
				</div>
				<button
					type="button"
					onClick={() => void handleDismiss("closed")}
					aria-label="Dismiss feedback prompt"
					className="-mt-1 -mr-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-espresso-50 transition-colors hover:bg-oat-light hover:text-espresso"
				>
					<X className="h-4 w-4" aria-hidden />
				</button>
			</div>
			<fieldset
				aria-label="Beta experience rating"
				className="m-0 mt-3 flex items-center gap-1 border-0 p-0"
				onMouseLeave={() => setHoverRating(null)}
			>
				{[1, 2, 3, 4, 5].map((value) => {
					const filled = value <= display;
					return (
						<button
							key={value}
							type="button"
							onClick={() => setRating(value)}
							onMouseEnter={() => setHoverRating(value)}
							aria-label={`${value} star${value === 1 ? "" : "s"}`}
							className="cursor-pointer rounded-md border-none bg-transparent p-1 text-stone transition-colors hover:text-sage"
						>
							<Star
								className={`h-5 w-5 transition-colors ${filled ? "fill-sage text-sage" : ""}`}
								aria-hidden
							/>
						</button>
					);
				})}
			</fieldset>
			<textarea
				value={comment}
				onChange={(event) => setComment(event.target.value)}
				rows={3}
				placeholder="What's working? What isn't?"
				className="mt-3 w-full resize-none rounded-md border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors focus:border-sage focus:ring-1 focus:ring-sage/30 focus:outline-none"
			/>
			{error ? (
				<p role="alert" className="m-0 mt-2 text-xs text-type-deadline">
					{error}
				</p>
			) : null}
			<div className="mt-3 flex items-center justify-end gap-1">
				<button
					type="button"
					onClick={() => void handleDismiss("snoozed")}
					disabled={submitting}
					className="cursor-pointer rounded-md border-none bg-transparent px-3 py-1.5 text-xs font-medium text-espresso-50 transition-colors hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
				>
					Remind me later
				</button>
				<button
					type="button"
					onClick={() => void handleSubmit()}
					disabled={submitting || rating === null}
					className="cursor-pointer rounded-md border-none bg-sage px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
				>
					{submitting ? "Sending..." : "Send feedback"}
				</button>
			</div>
		</div>
	);
}
