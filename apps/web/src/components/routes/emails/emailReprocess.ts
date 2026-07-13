import type { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";

export type ReprocessResult = FunctionReturnType<
	typeof api.ingestion_actions.reprocessMessage
>;

export type ReprocessMessageStatus =
	| "received"
	| "processed"
	| "needsReview"
	| "archived"
	| "capped"
	| "withheld"
	| "error";

export const REPROCESS_GUIDANCE_MAX_LENGTH = 500;

// Eligible statuses mirror the backend's manual-reprocess gate: previously
// capped emails may retry once capacity frees up; archived/withheld/received
// emails never show the action.
export const canReprocessMessage = (
	status: ReprocessMessageStatus | undefined,
) =>
	status === "processed" ||
	status === "needsReview" ||
	status === "error" ||
	status === "capped";

export type ReprocessBanner =
	| { kind: "success"; message: string }
	| { kind: "info"; message: string }
	| { kind: "billing"; message: string }
	| { kind: "error"; message: string };

export const formatReprocessRetryTime = (retryAt: number, now = Date.now()) => {
	const date = new Date(retryAt);
	const time = date.toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});
	if (new Date(now).toDateString() === date.toDateString()) return time;
	return `${date.toLocaleDateString("en-US", { weekday: "short" })} ${time}`;
};

// Maps an action result to the inline banner. Returns null for
// blocked:not_eligible — the action hides itself and the reactive query
// reconciles the message state.
export const describeReprocessResult = (
	result: ReprocessResult,
	now = Date.now(),
): ReprocessBanner | null => {
	switch (result.status) {
		case "completed": {
			const count = result.newCandidateIds.length;
			return {
				kind: "success",
				message: `Found ${count} new item${count === 1 ? "" : "s"}.`,
			};
		}
		case "no_new_items":
			return { kind: "success", message: "No additional items found." };
		case "already_processing":
			return {
				kind: "info",
				message: "This email is already being processed.",
			};
		case "rate_limited":
			return {
				kind: "info",
				message: `Reprocessing is limited to a few attempts per day. Try again after ${formatReprocessRetryTime(result.retryAt, now)}.`,
			};
		case "blocked":
			switch (result.reason) {
				case "billing_required":
					return {
						kind: "billing",
						message: "Reprocessing needs an active subscription.",
					};
				case "email_cap":
					return {
						kind: "info",
						message:
							"You've reached this month's email limit. Processing resumes next month.",
					};
				case "not_eligible":
					return null;
			}
			return null;
		case "error":
			return {
				kind: "error",
				message:
					result.code === "timeout" || result.code === "stale_timeout"
						? "Reprocessing timed out. Try again."
						: "Reprocessing failed. Try again.",
			};
	}
};

// Analytics payload builders keep the events to their allow-listed fields —
// never guidance text, subject, sender, body content, or message ids.
export const buildReprocessStartedProps = (
	surface: "web" | "mobile",
	guidance: string,
) => ({ surface, hasGuidance: guidance.trim().length > 0 });

export const buildReprocessCompletedProps = (
	surface: "web" | "mobile",
	result: ReprocessResult,
) => ({
	surface,
	outcome:
		result.status === "completed" ? ("new_items" as const) : result.status,
	newCandidateCount:
		result.status === "completed" ? result.newCandidateIds.length : 0,
});

// State the email-detail page hook hands to the candidates list so partial
// results stay usable while a reprocess runs.
export type EmailReprocessControlsState = {
	available: boolean;
	disabled: boolean;
	isReprocessing: boolean;
	banner: ReprocessBanner | null;
	newCandidateIds: ReadonlySet<Id<"extractionCandidates">>;
	openSheet: () => void;
};
