import type { Id } from "@convex/_generated/dataModel";
import { describe, expect, test } from "vitest";
import {
	buildReprocessCompletedProps,
	buildReprocessStartedProps,
	canReprocessMessage,
	describeReprocessResult,
	formatReprocessRetryTime,
	REPROCESS_GUIDANCE_MAX_LENGTH,
} from "./emailReprocess";

const runId = "run1" as Id<"messageExtractionRuns">;
const candidateIds = [
	"candidate1",
	"candidate2",
] as Id<"extractionCandidates">[];

describe("canReprocessMessage", () => {
	test("shows the action for processed, needsReview, error, and capped", () => {
		expect(canReprocessMessage("processed")).toBe(true);
		expect(canReprocessMessage("needsReview")).toBe(true);
		expect(canReprocessMessage("error")).toBe(true);
		expect(canReprocessMessage("capped")).toBe(true);
	});

	test("hides the action for archived, withheld, received, and unknown", () => {
		expect(canReprocessMessage("archived")).toBe(false);
		expect(canReprocessMessage("withheld")).toBe(false);
		expect(canReprocessMessage("received")).toBe(false);
		expect(canReprocessMessage(undefined)).toBe(false);
	});
});

describe("describeReprocessResult", () => {
	test("maps completed to a Found N new items banner", () => {
		expect(
			describeReprocessResult({
				status: "completed",
				runId,
				newCandidateIds: candidateIds,
			}),
		).toEqual({ kind: "success", message: "Found 2 new items." });
		expect(
			describeReprocessResult({
				status: "completed",
				runId,
				newCandidateIds: candidateIds.slice(0, 1),
			}),
		).toEqual({ kind: "success", message: "Found 1 new item." });
	});

	test("maps no_new_items", () => {
		expect(describeReprocessResult({ status: "no_new_items", runId })).toEqual({
			kind: "success",
			message: "No additional items found.",
		});
	});

	test("maps already_processing", () => {
		expect(
			describeReprocessResult({ status: "already_processing", runId }),
		).toEqual({
			kind: "info",
			message: "This email is already being processed.",
		});
	});

	test("maps rate_limited using retryAt", () => {
		const now = new Date("2026-07-13T09:00:00").getTime();
		const retryAt = new Date("2026-07-13T14:30:00").getTime();
		const banner = describeReprocessResult(
			{ status: "rate_limited", retryAt },
			now,
		);
		expect(banner?.kind).toBe("info");
		expect(banner?.message).toContain(formatReprocessRetryTime(retryAt, now));
	});

	test("maps blocked reasons", () => {
		expect(
			describeReprocessResult({
				status: "blocked",
				reason: "billing_required",
			}),
		).toEqual({
			kind: "billing",
			message: "Reprocessing needs an active subscription.",
		});
		expect(
			describeReprocessResult({ status: "blocked", reason: "email_cap" })
				?.message,
		).toContain("email limit");
		// not_eligible hides the action instead of showing a banner.
		expect(
			describeReprocessResult({ status: "blocked", reason: "not_eligible" }),
		).toBeNull();
	});

	test("maps error codes to retryable copy", () => {
		expect(
			describeReprocessResult({
				status: "error",
				runId: null,
				code: "provider_failed",
			}),
		).toEqual({ kind: "error", message: "Reprocessing failed. Try again." });
		expect(
			describeReprocessResult({ status: "error", runId, code: "timeout" })
				?.message,
		).toBe("Reprocessing timed out. Try again.");
		expect(
			describeReprocessResult({ status: "error", runId, code: "stale_timeout" })
				?.message,
		).toBe("Reprocessing timed out. Try again.");
	});
});

describe("formatReprocessRetryTime", () => {
	test("uses time-only for same-day and adds weekday otherwise", () => {
		const now = new Date("2026-07-13T09:00:00").getTime();
		const sameDay = new Date("2026-07-13T14:30:00").getTime();
		const nextDay = new Date("2026-07-14T08:15:00").getTime();
		expect(formatReprocessRetryTime(sameDay, now)).toBe("2:30 PM");
		expect(formatReprocessRetryTime(nextDay, now)).toBe("Tue 8:15 AM");
	});
});

describe("analytics payloads", () => {
	const guidance = "There's a permission slip due Friday.";

	test("started payload carries only surface and hasGuidance", () => {
		const props = buildReprocessStartedProps("web", guidance);
		expect(props).toEqual({ surface: "web", hasGuidance: true });
		expect(Object.keys(props).sort()).toEqual(["hasGuidance", "surface"]);
		expect(JSON.stringify(props)).not.toContain("permission slip");
		expect(buildReprocessStartedProps("web", "   ").hasGuidance).toBe(false);
	});

	test("completed payload carries only surface, outcome, and candidate count", () => {
		const props = buildReprocessCompletedProps("web", {
			status: "completed",
			runId,
			newCandidateIds: candidateIds,
		});
		expect(props).toEqual({
			surface: "web",
			outcome: "new_items",
			newCandidateCount: 2,
		});
		expect(Object.keys(props).sort()).toEqual([
			"newCandidateCount",
			"outcome",
			"surface",
		]);
		expect(JSON.stringify(props)).not.toContain("candidate1");
	});

	test("completed payload maps every non-completed status to its outcome", () => {
		expect(
			buildReprocessCompletedProps("web", { status: "no_new_items", runId })
				.outcome,
		).toBe("no_new_items");
		expect(
			buildReprocessCompletedProps("web", {
				status: "already_processing",
				runId,
			}).outcome,
		).toBe("already_processing");
		expect(
			buildReprocessCompletedProps("web", {
				status: "rate_limited",
				retryAt: 1,
			}),
		).toEqual({
			surface: "web",
			outcome: "rate_limited",
			newCandidateCount: 0,
		});
		expect(
			buildReprocessCompletedProps("web", {
				status: "blocked",
				reason: "billing_required",
			}).outcome,
		).toBe("blocked");
		expect(
			buildReprocessCompletedProps("web", {
				status: "error",
				runId: null,
				code: "parse_failed",
			}).outcome,
		).toBe("error");
	});
});

describe("guidance limit", () => {
	test("matches the backend limit", () => {
		expect(REPROCESS_GUIDANCE_MAX_LENGTH).toBe(500);
	});
});
