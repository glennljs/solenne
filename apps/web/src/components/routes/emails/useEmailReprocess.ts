import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useAction } from "convex/react";
import { useCallback, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import {
	buildReprocessCompletedProps,
	buildReprocessStartedProps,
	canReprocessMessage,
	describeReprocessResult,
	type EmailReprocessControlsState,
	type ReprocessBanner,
	type ReprocessMessageStatus,
} from "./emailReprocess";

type UseEmailReprocessArgs = {
	messageId: Id<"messages">;
	status: ReprocessMessageStatus | undefined;
	isExtractionProcessing: boolean;
};

export const useEmailReprocess = ({
	messageId,
	status,
	isExtractionProcessing,
}: UseEmailReprocessArgs) => {
	const reprocessMessage = useAction(api.ingestion_actions.reprocessMessage);
	const [sheetOpen, setSheetOpen] = useState(false);
	const [guidance, setGuidance] = useState("");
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

	const submit = useCallback(async () => {
		if (submitting) return;
		const trimmedGuidance = guidance.trim();
		const requestId = retryRequestIdRef.current ?? crypto.randomUUID();
		setSheetOpen(false);
		setSubmitting(true);
		setBanner(null);
		setNewCandidateIds(new Set());
		trackEvent(
			"email_reprocess_started",
			buildReprocessStartedProps("web", trimmedGuidance),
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
				buildReprocessCompletedProps("web", result),
			);
			if (result.status === "completed") {
				setNewCandidateIds(new Set(result.newCandidateIds));
			}
			if (result.status === "blocked" && result.reason === "not_eligible") {
				setHidden(true);
			}
			setBanner(describeReprocessResult(result));
		} catch (error) {
			retryRequestIdRef.current = requestId;
			log.error("Reprocess email failed", {
				messageId,
				error: error instanceof Error ? error.message : String(error),
			});
			trackEvent("email_reprocess_completed", {
				surface: "web",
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
	}, [guidance, messageId, reprocessMessage, submitting]);

	const controls: EmailReprocessControlsState = {
		available: !hidden && canReprocessMessage(status),
		disabled: isExtractionProcessing || submitting,
		isReprocessing: submitting || isExtractionProcessing,
		banner,
		newCandidateIds,
		openSheet: () => setSheetOpen(true),
	};

	return {
		controls,
		sheetOpen,
		setSheetOpen,
		guidance,
		setGuidance,
		submitting,
		submit,
	};
};
