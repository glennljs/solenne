import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { Check, MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";

type EmailExtractionFeedbackProps = {
	messageId: Id<"messages">;
	alreadySubmitted: boolean;
};

export const EmailExtractionFeedback = ({
	messageId,
	alreadySubmitted,
}: EmailExtractionFeedbackProps) => {
	const flagMissedExtraction = useMutation(api.ingestion.flagMissedExtraction);
	const [open, setOpen] = useState(false);
	const [comment, setComment] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [submitted, setSubmitted] = useState(alreadySubmitted);
	const [error, setError] = useState<string | null>(null);

	if (submitted) {
		return (
			<p className="m-0 mt-3 inline-flex items-center gap-1.5 text-xs text-espresso-50">
				<Check className="h-3.5 w-3.5 text-sage" aria-hidden />
				Thanks — your feedback helps us improve future extractions.
			</p>
		);
	}

	if (!open) {
		return (
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="mt-3 inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-xs font-medium text-sage-dark transition-colors hover:text-sage"
			>
				<MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
				Should we have found something?
			</button>
		);
	}

	const handleSubmit = async () => {
		if (submitting) return;
		const trimmed = comment.trim();
		setSubmitting(true);
		setError(null);
		try {
			await flagMissedExtraction({
				messageId,
				comment: trimmed ? trimmed : undefined,
			});
			trackEvent("missed_extraction_feedback_submitted", {
				hasComment: trimmed.length > 0,
			});
			setSubmitted(true);
		} catch (err) {
			log.error("Submit missed-extraction feedback failed", {
				messageId,
				error: err instanceof Error ? err.message : String(err),
			});
			setError("Couldn't send feedback. Try again.");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="mt-4">
			<p className="m-0 text-sm font-semibold text-espresso">
				What did we miss?
			</p>
			<p className="m-0 mt-1 text-xs text-espresso-50">
				Tell us what you expected — we'll use it to improve future extractions.
			</p>
			<textarea
				value={comment}
				onChange={(event) => setComment(event.target.value)}
				rows={3}
				placeholder="e.g. There's a permission slip due Friday."
				className="mt-3 w-full resize-none rounded-md border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
			/>
			{error ? (
				<p role="alert" className="m-0 mt-2 text-xs text-type-deadline">
					{error}
				</p>
			) : null}
			<div className="mt-3 flex items-center gap-1">
				<button
					type="button"
					onClick={() => void handleSubmit()}
					disabled={submitting}
					className="rounded-md border-none bg-sage px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
				>
					{submitting ? "Sending..." : "Send feedback"}
				</button>
				<button
					type="button"
					onClick={() => {
						setOpen(false);
						setError(null);
					}}
					disabled={submitting}
					className="rounded-md border-none bg-transparent px-3 py-1.5 text-xs font-medium text-espresso-50 transition-colors hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
				>
					Cancel
				</button>
			</div>
		</div>
	);
};
