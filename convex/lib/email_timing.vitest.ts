import { describe, expect, it } from "vitest";
import { resolveExtractedCandidateTiming } from "./email_timing";

const sentAt = Date.parse("2026-04-01T08:00:00+08:00");
const receivedAt = Date.parse("2026-04-01T08:05:00+08:00");

describe("resolveExtractedCandidateTiming", () => {
	it("resolves an exact event timestamp in the source timezone", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "Tuesday, April 7 at 7:00 PM",
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-04-07T19:00:00+08:00"));
		expect(resolved.requiresReviewOverride).toBeUndefined();
	});

	it("anchors relative date-only deadline phrases to all-day dates", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "task",
			dueText: "today",
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.dueAt).toBe(Date.parse("2026-04-01T00:00:00+08:00"));
		expect(resolved.allDay).toBe(true);
	});

	it("resolves tomorrow with an explicit time", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "pickup",
			startText: "tomorrow after 3:00 PM",
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-04-02T15:00:00+08:00"));
	});

	it("forces review for tonight without a concrete time", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "tonight",
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.startAt).toBeUndefined();
		expect(resolved.requiresReviewOverride).toBe(true);
	});

	it("keeps unstable next-weekday phrases in review", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "next Tuesday",
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.startAt).toBeUndefined();
		expect(resolved.requiresReviewOverride).toBe(true);
	});

	it("normalizes date-only events as all-day starts", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "Tuesday, April 16",
			allDayHint: true,
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-04-16T00:00:00+08:00"));
		expect(resolved.allDay).toBe(true);
	});

	it("normalizes date-only deadlines as all-day dates", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "form",
			dueText: "Friday, April 3",
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.dueAt).toBe(Date.parse("2026-04-03T00:00:00+08:00"));
		expect(resolved.allDay).toBe(true);
	});

	it("resolves date-only ranges into all-day start and end timestamps", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "Thursday, April 16 to Friday, April 17",
			allDayHint: true,
			sentAt,
			receivedAt,
			timezone: "Asia/Singapore",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-04-16T00:00:00+08:00"));
		expect(resolved.endAt).toBe(Date.parse("2026-04-17T23:59:59.999+08:00"));
		expect(resolved.allDay).toBe(true);
	});

	it("falls back to the email timestamp offset when no user timezone exists", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "Saturday, April 11 at 8:00 PM",
			sentAt: Date.parse("2026-04-01T08:00:00-07:00"),
			receivedAt: Date.parse("2026-04-01T08:05:00-07:00"),
			emailTimezoneOffsetMinutes: -420,
		});

		expect(resolved.startAt).toBe(Date.parse("2026-04-11T20:00:00-07:00"));
	});

	it("defaults extraction timing to day-month numeric dates", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "04/05/2026",
			sentAt: Date.parse("2026-01-01T08:00:00Z"),
			receivedAt: Date.parse("2026-01-01T08:05:00Z"),
			timezone: "UTC",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-05-04T00:00:00Z"));
		expect(resolved.requiresReviewOverride).toBeUndefined();
	});

	it("can resolve month-day numeric dates when the household prefers it", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "04/05/2026",
			sentAt: Date.parse("2026-01-01T08:00:00Z"),
			receivedAt: Date.parse("2026-01-01T08:05:00Z"),
			timezone: "UTC",
			dateFormatPreference: "month_day",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-04-05T00:00:00Z"));
		expect(resolved.requiresReviewOverride).toBeUndefined();
	});
});
