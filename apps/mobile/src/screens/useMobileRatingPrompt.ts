import { useMutation } from "convex/react";
import { useCallback } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import { isReviewAvailable, requestReview } from "@/lib/storeReview";

type RecordApproval = () => Promise<{ shouldRequestReview: boolean }>;
type MarkRequested = () => Promise<unknown>;

/**
 * Core orchestration, dependency-injected so it can be unit tested without
 * rendering a hook. Records a mobile approval and, on the qualifying (second+)
 * approval, fires the native review prompt exactly once. All failures are
 * swallowed — a rating prompt must never surface an error over a successful
 * approval.
 */
export const maybeRequestMobileReview = async (
	recordApproval: RecordApproval,
	markRequested: MarkRequested,
): Promise<void> => {
	try {
		const { shouldRequestReview } = await recordApproval();
		if (!shouldRequestReview) return;
		if (!(await isReviewAvailable())) {
			trackEvent("rating_prompt_unavailable", { surface: "ios" });
			return;
		}
		await requestReview();
		trackEvent("rating_prompt_requested", { surface: "ios" });
		// Only latch after requestReview resolves: if it threw we leave the user
		// eligible so a later approval can retry (see recordMobileEmailApproval).
		await markRequested();
	} catch (error) {
		log.error("Mobile rating prompt failed", {
			error: error instanceof Error ? error.message : String(error),
		});
	}
};

/**
 * Returns a fire-and-forget callback to run *after* a successful mobile
 * email-extraction approval. Call as `void maybeRequestReview()` so it never
 * blocks the approval UI.
 */
export const useMobileRatingPrompt = (): (() => Promise<void>) => {
	const recordApproval = useMutation(api.users.recordMobileEmailApproval);
	const markRequested = useMutation(api.users.markMobileRatingPromptRequested);

	return useCallback(
		() =>
			maybeRequestMobileReview(
				() => recordApproval({}),
				() => markRequested({}),
			),
		[recordApproval, markRequested],
	);
};
