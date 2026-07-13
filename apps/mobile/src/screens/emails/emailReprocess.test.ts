import type { Id } from "@convex/_generated/dataModel";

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
	test("maps completed and no_new_items to success banners", () => {
		expect(
			describeReprocessResult({
				status: "completed",
				runId,
				newCandidateIds: candidateIds,
			}),
		).toEqual({ kind: "success", message: "Found 2 new items." });
		expect(describeReprocessResult({ status: "no_new_items", runId })).toEqual({
			kind: "success",
			message: "No additional items found.",
		});
	});

	test("maps already_processing and rate_limited to info banners", () => {
		expect(
			describeReprocessResult({ status: "already_processing", runId }),
		).toEqual({
			kind: "info",
			message: "This email is already being processed.",
		});
		const now = new Date("2026-07-13T09:00:00").getTime();
		const retryAt = new Date("2026-07-13T14:30:00").getTime();
		expect(
			describeReprocessResult({ status: "rate_limited", retryAt }, now)
				?.message,
		).toContain(formatReprocessRetryTime(retryAt, now));
	});

	test("maps blocked reasons, hiding not_eligible", () => {
		expect(
			describeReprocessResult({ status: "blocked", reason: "billing_required" })
				?.kind,
		).toBe("billing");
		expect(
			describeReprocessResult({ status: "blocked", reason: "email_cap" })
				?.message,
		).toContain("email limit");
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
	});
});

describe("analytics payloads", () => {
	const guidance = "There's a permission slip due Friday.";

	test("started payload carries only surface and hasGuidance", () => {
		const props = buildReprocessStartedProps("mobile", guidance);
		expect(props).toEqual({ surface: "mobile", hasGuidance: true });
		expect(Object.keys(props).sort()).toEqual(["hasGuidance", "surface"]);
		expect(JSON.stringify(props)).not.toContain("permission slip");
		expect(buildReprocessStartedProps("mobile", "  ").hasGuidance).toBe(false);
	});

	test("completed payload carries only surface, outcome, and candidate count", () => {
		const props = buildReprocessCompletedProps("mobile", {
			status: "completed",
			runId,
			newCandidateIds: candidateIds,
		});
		expect(props).toEqual({
			surface: "mobile",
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

	test("maps non-completed statuses to their outcomes", () => {
		expect(
			buildReprocessCompletedProps("mobile", { status: "no_new_items", runId }),
		).toEqual({
			surface: "mobile",
			outcome: "no_new_items",
			newCandidateCount: 0,
		});
		expect(
			buildReprocessCompletedProps("mobile", {
				status: "blocked",
				reason: "email_cap",
			}).outcome,
		).toBe("blocked");
		expect(
			buildReprocessCompletedProps("mobile", {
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
