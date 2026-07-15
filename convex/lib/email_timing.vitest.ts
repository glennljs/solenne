import { describe, expect, it } from "vitest";
import {
	resolveExtractedCandidateTiming,
	resolveQueryTimingRange,
} from "./email_timing";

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

	it("keeps booking dates when vendor-formatted weekdays split the clock parse", () => {
		const resolved = resolveExtractedCandidateTiming({
			itemType: "event",
			startText: "Sep 14, 2026 Mon After 3:00 PM",
			endText: "Sep 17, 2026 Thu Before 12:00 PM",
			allDayHint: false,
			sentAt: Date.parse("2026-07-15T20:00:00+08:00"),
			receivedAt: Date.parse("2026-07-15T20:05:00+08:00"),
			timezone: "Asia/Seoul",
			dateFormatPreference: "month_day",
		});

		expect(resolved.startAt).toBe(Date.parse("2026-09-14T15:00:00+09:00"));
		expect(resolved.endAt).toBe(Date.parse("2026-09-17T12:00:00+09:00"));
		expect(resolved.allDay).toBe(false);
		expect(resolved.requiresReviewOverride).toBeUndefined();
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

describe("resolveQueryTimingRange", () => {
	// Thursday, 2026-06-04 08:00 in Singapore.
	const anchorMs = Date.parse("2026-06-04T08:00:00+08:00");
	const timezone = "Asia/Singapore";

	const resolve = (text: string) =>
		resolveQueryTimingRange({ text, anchorMs, timezone });

	it("resolves next week to the next calendar week", () => {
		const range = resolve("next week");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-06-08T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-14T23:59:59.999+08:00"));
		expect(range?.rangeLabel).toBe("2026-06-08 to 2026-06-14");
	});

	it("resolves this weekend to the current week's Saturday and Sunday", () => {
		const range = resolve("this weekend");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-06-06T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-07T23:59:59.999+08:00"));
	});

	it("resolves next month to the next calendar month", () => {
		const range = resolve("next month");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-07-01T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-07-31T23:59:59.999+08:00"));
	});

	it("resolves the week after next", () => {
		const range = resolve("the week after next");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-06-15T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-21T23:59:59.999+08:00"));
	});

	it("resolves a rolling next-N-days window", () => {
		const range = resolve("the next 10 days");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-06-04T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-14T23:59:59.999+08:00"));
	});

	it("resolves rest of the month from the anchor", () => {
		const range = resolve("rest of the month");
		expect(range?.rangeStartAt).toBe(anchorMs);
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-30T23:59:59.999+08:00"));
	});

	it("resolves a bare month name to its next occurrence", () => {
		const range = resolve("in March");
		expect(range?.rangeStartAt).toBe(Date.parse("2027-03-01T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2027-03-31T23:59:59.999+08:00"));
	});

	it("resolves a month with an explicit year", () => {
		const range = resolve("June 2027");
		expect(range?.rangeStartAt).toBe(Date.parse("2027-06-01T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2027-06-30T23:59:59.999+08:00"));
	});

	it("resolves explicit date ranges through the phrase parser", () => {
		const range = resolve("June 15 to June 20");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-06-15T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-20T23:59:59.999+08:00"));
	});

	it("widens single days to whole-day ranges", () => {
		const range = resolve("tomorrow");
		expect(range?.rangeStartAt).toBe(Date.parse("2026-06-05T00:00:00+08:00"));
		expect(range?.rangeEndAt).toBe(Date.parse("2026-06-05T23:59:59.999+08:00"));
	});

	it("returns null for phrases that name no concrete window", () => {
		expect(resolve("soon")).toBeNull();
		expect(resolve("sometime")).toBeNull();
		expect(resolve("whenever works")).toBeNull();
	});
});
