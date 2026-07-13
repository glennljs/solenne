import type { Id } from "@convex/_generated/dataModel";
import { useAction } from "convex/react";
import { useCallback, useRef, useState } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";

import {
	buildReprocessCompletedProps,
	buildReprocessStartedProps,
	canReprocessMessage,
	describeReprocessResult,
	type ReprocessBanner,
	type ReprocessMessageStatus,
} from "./emailReprocess";

type UseEmailReprocessArgs = {
	messageId: Id<"messages">;
	status: ReprocessMessageStatus | undefined;
	isExtractionProcessing: boolean;
};

const makeRequestId = () =>
	`rp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

// Owns the reprocess call and its result state. The guidance form itself is
// the /reprocess-email route; it hands the collected guidance to `submit` via
// the reprocess route resolver.
export const useEmailReprocess = ({
	messageId,
	status,
	isExtractionProcessing,
}: UseEmailReprocessArgs) => {
	const reprocessMessage = useAction(api.ingestion_actions.reprocessMessage);
	const [submitting, setSubmitting] = useState(false);
	const [banner, setBanner] = useState<ReprocessBanner | null>(null);
	// Set after blocked:not_eligible until the reactive query catches up.
	const [hidden, setHidden] = useState(false);
	const [newCandidateIds, setNewCandidateIds] = useState<
		ReadonlySet<Id<"extractionCandidates">>
	>(new Set());
	// A thrown call (network failure) keeps its request id so retrying the same
	// attempt stays idempotent; a returned result clears it so the next attempt
	// is deliberately fresh.
	const retryRequestIdRef = useRef<string | null>(null);

	const submit = useCallback(
		async (guidanceRaw: string) => {
			if (submitting) return;
			const trimmedGuidance = guidanceRaw.trim();
			const requestId = retryRequestIdRef.current ?? makeRequestId();
			setSubmitting(true);
			setBanner(null);
			setNewCandidateIds(new Set());
			trackEvent(
				"email_reprocess_started",
				buildReprocessStartedProps("mobile", trimmedGuidance),
			);
			try {
				const result = await reprocessMessage({
					messageId,
					requestId,
					guidance: trimmedGuidance || undefined,
				});
				retryRequestIdRef.current = null;
				trackEvent(
					"email_reprocess_completed",
					buildReprocessCompletedProps("mobile", result),
				);
				if (result.status === "completed") {
					setNewCandidateIds(new Set(result.newCandidateIds));
				}
				if (result.status === "blocked" && result.reason === "not_eligible") {
					setHidden(true);
				}
				setBanner(describeReprocessResult(result));
			} catch (_error) {
				retryRequestIdRef.current = requestId;
				trackEvent("email_reprocess_completed", {
					surface: "mobile",
					outcome: "error",
					newCandidateCount: 0,
				});
				setBanner({
					kind: "error",
					message: "Couldn't reprocess this email. Try again.",
				});
			} finally {
				setSubmitting(false);
			}
		},
		[messageId, reprocessMessage, submitting],
	);

	return {
		available: !hidden && canReprocessMessage(status),
		disabled: isExtractionProcessing || submitting,
		isReprocessing: submitting || isExtractionProcessing,
		banner,
		newCandidateIds,
		submit,
	};
};
