import { describe, expect, it } from "vitest";
import {
	addDaysToLocalDate,
	buildOccurrenceTiming,
	deriveSeriesTiming,
	describeRecurrence,
	diffLocalDays,
	epochToLocalDate,
	expandOccurrenceDates,
	formatLocalDateLabel,
	getLocalWeekday,
	getRecurrenceRuleValidationError,
	localDateTimeToEpoch,
	parseLocalDate,
	parseRecurrenceText,
	type RecurrenceRule,
} from "./index";

const HOUR_MS = 3_600_000;
const NY = "America/New_York";

const rule = (overrides: Partial<RecurrenceRule>): RecurrenceRule => ({
	frequency: "daily",
	interval: 1,
	anchorDate: "2026-07-06",
	...overrides,
});

describe("local date helpers", () => {
	it("parses and rejects local dates", () => {
		expect(parseLocalDate("2026-07-06")).toEqual({
			year: 2026,
			month: 7,
			day: 6,
		});
		expect(parseLocalDate("2026-02-29")).toBeNull();
		expect(parseLocalDate("2024-02-29")).toEqual({
			year: 2024,
			month: 2,
			day: 29,
		});
		expect(parseLocalDate("2026-13-01")).toBeNull();
		expect(parseLocalDate("garbage")).toBeNull();
	});

	it("adds days across month and year boundaries", () => {
		expect(addDaysToLocalDate("2026-01-31", 1)).toBe("2026-02-01");
		expect(addDaysToLocalDate("2026-12-31", 1)).toBe("2027-01-01");
		expect(addDaysToLocalDate("2026-03-01", -1)).toBe("2026-02-28");
	});

	it("computes day diffs and weekdays", () => {
		expect(diffLocalDays("2026-07-01", "2026-07-31")).toBe(30);
		// 2026-07-06 is a Monday.
		expect(getLocalWeekday("2026-07-06")).toBe(1);
		expect(getLocalWeekday("2026-07-05")).toBe(0);
	});
});

describe("expandOccurrenceDates", () => {
	const expand = (
		r: RecurrenceRule,
		options?: Partial<Parameters<typeof expandOccurrenceDates>[1]>,
	) =>
		expandOccurrenceDates(r, {
			afterDate: addDaysToLocalDate(r.anchorDate, -1),
			toDate: addDaysToLocalDate(r.anchorDate, 60),
			alreadyGeneratedCount: 0,
			...options,
		});

	it("expands daily with interval", () => {
		expect(
			expand(rule({ frequency: "daily", interval: 3 }), {
				toDate: "2026-07-16",
			}),
		).toEqual(["2026-07-06", "2026-07-09", "2026-07-12", "2026-07-15"]);
	});

	it("expands weekly on multiple weekdays across week boundaries", () => {
		// Anchor Mon 2026-07-06; Tue+Thu selected; anchor's own Monday is not in the set.
		expect(
			expand(rule({ frequency: "weekly", byWeekdays: [2, 4] }), {
				toDate: "2026-07-17",
			}),
		).toEqual(["2026-07-07", "2026-07-09", "2026-07-14", "2026-07-16"]);
	});

	it("expands every-2-weeks from the anchor week", () => {
		expect(
			expand(rule({ frequency: "weekly", interval: 2 }), {
				toDate: "2026-08-04",
			}),
		).toEqual(["2026-07-06", "2026-07-20", "2026-08-03"]);
	});

	it("defaults weekly to the anchor weekday", () => {
		expect(
			expand(rule({ frequency: "weekly" }), { toDate: "2026-07-20" }),
		).toEqual(["2026-07-06", "2026-07-13", "2026-07-20"]);
	});

	it("skips short months for monthly day-31", () => {
		expect(
			expand(rule({ frequency: "monthly", anchorDate: "2026-01-31" }), {
				afterDate: "2026-01-30",
				toDate: "2026-06-30",
			}),
		).toEqual(["2026-01-31", "2026-03-31", "2026-05-31"]);
	});

	it("only emits Feb 29 in leap years", () => {
		expect(
			expand(rule({ frequency: "yearly", anchorDate: "2024-02-29" }), {
				afterDate: "2024-02-28",
				toDate: "2029-01-01",
			}),
		).toEqual(["2024-02-29", "2028-02-29"]);
	});

	it("treats afterDate as exclusive and untilDate as inclusive", () => {
		expect(
			expand(rule({ untilDate: "2026-07-08" }), {
				afterDate: "2026-07-06",
				toDate: "2026-08-01",
			}),
		).toEqual(["2026-07-07", "2026-07-08"]);
	});

	it("enforces count across batched runs", () => {
		const r = rule({ count: 5 });
		const first = expand(r, { limit: 3 });
		expect(first).toEqual(["2026-07-06", "2026-07-07", "2026-07-08"]);
		const second = expand(r, {
			afterDate: first[first.length - 1],
			alreadyGeneratedCount: 3,
		});
		expect(second).toEqual(["2026-07-09", "2026-07-10"]);
		expect(
			expand(r, { afterDate: second[1], alreadyGeneratedCount: 5 }),
		).toEqual([]);
	});

	it("respects the per-run limit", () => {
		expect(expand(rule({}), { limit: 2 })).toHaveLength(2);
	});

	it("returns nothing when the window is before the anchor", () => {
		expect(
			expand(rule({}), { afterDate: "2026-01-01", toDate: "2026-07-05" }),
		).toEqual([]);
	});
});

describe("timezone conversion", () => {
	it("keeps 09:00 local across the spring-forward transition", () => {
		// US DST began 2026-03-08.
		const before = localDateTimeToEpoch("2026-03-07", 9 * 60, NY);
		const after = localDateTimeToEpoch("2026-03-08", 9 * 60, NY);
		expect(after - before).toBe(23 * HOUR_MS);
		expect(epochToLocalDate(after, NY)).toBe("2026-03-08");
	});

	it("keeps 09:00 local across the fall-back transition", () => {
		// US DST ends 2026-11-01.
		const before = localDateTimeToEpoch("2026-10-31", 9 * 60, NY);
		const after = localDateTimeToEpoch("2026-11-01", 9 * 60, NY);
		expect(after - before).toBe(25 * HOUR_MS);
	});

	it("round-trips dates through epoch", () => {
		const epoch = localDateTimeToEpoch("2026-07-06", 0, NY);
		expect(epochToLocalDate(epoch, NY)).toBe("2026-07-06");
		// Just before local midnight stays on the prior day.
		expect(epochToLocalDate(epoch - 1, NY)).toBe("2026-07-05");
	});
});

describe("timing templates", () => {
	it("round-trips a timed due item", () => {
		const dueAt = localDateTimeToEpoch("2026-07-06", 16 * 60 + 30, NY);
		const derived = deriveSeriesTiming({ dueAt, allDay: null }, NY);
		expect(derived).toEqual({
			anchorDate: "2026-07-06",
			timing: { timingKind: "due", allDay: false, timeOfDayMinutes: 990 },
		});
		expect(
			buildOccurrenceTiming(derived!.timing, "2026-07-13", NY),
		).toEqual({
			dueAt: localDateTimeToEpoch("2026-07-13", 990, NY),
			allDay: undefined,
		});
	});

	it("round-trips an all-day due item", () => {
		const dueAt = localDateTimeToEpoch("2026-07-06", 0, NY);
		const derived = deriveSeriesTiming({ dueAt, allDay: true }, NY);
		expect(derived?.timing).toEqual({
			timingKind: "due",
			allDay: true,
			timeOfDayMinutes: undefined,
		});
		expect(buildOccurrenceTiming(derived!.timing, "2026-07-07", NY)).toEqual({
			dueAt: localDateTimeToEpoch("2026-07-07", 0, NY),
			allDay: true,
		});
	});

	it("round-trips a timed range and preserves duration across DST", () => {
		const startAt = localDateTimeToEpoch("2026-07-06", 16 * 60, NY);
		const endAt = startAt + 90 * 60_000;
		const derived = deriveSeriesTiming({ startAt, endAt, allDay: false }, NY);
		expect(derived?.timing).toEqual({
			timingKind: "range",
			allDay: false,
			timeOfDayMinutes: 960,
			durationDays: undefined,
			durationMinutes: 90,
		});
		const occurrence = buildOccurrenceTiming(
			derived!.timing,
			"2026-11-02",
			NY,
		);
		expect(occurrence.endAt! - occurrence.startAt!).toBe(90 * 60_000);
		expect(epochToLocalDate(occurrence.startAt!, NY)).toBe("2026-11-02");
	});

	it("round-trips an all-day multi-day range", () => {
		const startAt = localDateTimeToEpoch("2026-07-06", 0, NY);
		const endAt = localDateTimeToEpoch("2026-07-08", 0, NY);
		const derived = deriveSeriesTiming({ startAt, endAt, allDay: true }, NY);
		expect(derived?.timing.durationDays).toBe(2);
		const occurrence = buildOccurrenceTiming(
			derived!.timing,
			"2026-08-03",
			NY,
		);
		expect(epochToLocalDate(occurrence.startAt!, NY)).toBe("2026-08-03");
		expect(epochToLocalDate(occurrence.endAt!, NY)).toBe("2026-08-05");
	});

	it("returns null for undated payloads", () => {
		expect(
			deriveSeriesTiming({ dueAt: null, startAt: null, endAt: null }, NY),
		).toBeNull();
	});

	it("derives a start-only event", () => {
		const startAt = localDateTimeToEpoch("2026-07-06", 8 * 60, NY);
		const derived = deriveSeriesTiming({ startAt, endAt: null }, NY);
		expect(derived?.timing).toEqual({
			timingKind: "start",
			allDay: false,
			timeOfDayMinutes: 480,
		});
	});
});

describe("getRecurrenceRuleValidationError", () => {
	it("accepts a valid rule", () => {
		expect(
			getRecurrenceRuleValidationError({
				frequency: "weekly",
				interval: 2,
				byWeekdays: [1, 3],
			}),
		).toBeNull();
	});

	it("rejects bad intervals, weekdays, ends, and counts", () => {
		expect(
			getRecurrenceRuleValidationError({ frequency: "daily", interval: 0 }),
		).toMatch(/interval/i);
		expect(
			getRecurrenceRuleValidationError({ frequency: "daily", interval: 1.5 }),
		).toMatch(/interval/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "daily",
				interval: 1,
				byWeekdays: [1],
			}),
		).toMatch(/weekly/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "weekly",
				interval: 1,
				byWeekdays: [7],
			}),
		).toMatch(/weekday/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "weekly",
				interval: 1,
				byWeekdays: [1, 1],
			}),
		).toMatch(/weekday/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "daily",
				interval: 1,
				untilDate: "not-a-date",
			}),
		).toMatch(/end date/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "daily",
				interval: 1,
				anchorDate: "2026-07-06",
				untilDate: "2026-07-01",
			}),
		).toMatch(/after/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "daily",
				interval: 1,
				count: 0,
			}),
		).toMatch(/times/i);
		expect(
			getRecurrenceRuleValidationError({
				frequency: "daily",
				interval: 1,
				count: 10_000,
			}),
		).toMatch(/times/i);
	});
});

describe("describeRecurrence", () => {
	it("labels each frequency", () => {
		expect(describeRecurrence(rule({}))).toBe("Daily");
		expect(describeRecurrence(rule({ interval: 3 }))).toBe("Every 3 days");
		expect(
			describeRecurrence(rule({ frequency: "weekly", byWeekdays: [1, 3] })),
		).toBe("Weekly on Mon, Wed");
		expect(
			describeRecurrence(
				rule({ frequency: "weekly", interval: 2, byWeekdays: [2] }),
			),
		).toBe("Every 2 weeks on Tue");
		expect(describeRecurrence(rule({ frequency: "weekly" }))).toBe(
			"Weekly on Mon",
		);
		expect(
			describeRecurrence(rule({ frequency: "monthly", anchorDate: "2026-07-15" })),
		).toBe("Monthly on day 15");
		expect(
			describeRecurrence(rule({ frequency: "yearly", anchorDate: "2026-06-15" })),
		).toBe("Yearly on Jun 15");
	});

	it("appends end conditions", () => {
		expect(describeRecurrence(rule({ untilDate: "2027-03-05" }))).toBe(
			"Daily until Mar 5, 2027",
		);
		expect(describeRecurrence(rule({ count: 12 }))).toBe("Daily, 12 times");
		expect(describeRecurrence(rule({ count: 1 }))).toBe("Daily, 1 time");
	});

	it("formats date labels", () => {
		expect(formatLocalDateLabel("2027-03-05")).toBe("Mar 5, 2027");
	});
});

describe("parseRecurrenceText", () => {
	const anchorWeekday = 1; // Monday

	it.each([
		["every day", { frequency: "daily", interval: 1 }],
		["daily", { frequency: "daily", interval: 1 }],
		["every other day", { frequency: "daily", interval: 2 }],
		["every 3 days", { frequency: "daily", interval: 3 }],
		["every two days", { frequency: "daily", interval: 2 }],
		[
			"every week",
			{ frequency: "weekly", interval: 1, byWeekdays: [1] },
		],
		[
			"biweekly",
			{ frequency: "weekly", interval: 2, byWeekdays: [1] },
		],
		[
			"every 2 weeks",
			{ frequency: "weekly", interval: 2, byWeekdays: [1] },
		],
		[
			"every tuesday",
			{ frequency: "weekly", interval: 1, byWeekdays: [2] },
		],
		[
			"tuesdays",
			{ frequency: "weekly", interval: 1, byWeekdays: [2] },
		],
		[
			"every tue and thu",
			{ frequency: "weekly", interval: 1, byWeekdays: [2, 4] },
		],
		[
			"every other tuesday",
			{ frequency: "weekly", interval: 2, byWeekdays: [2] },
		],
		[
			"every 2 weeks on friday",
			{ frequency: "weekly", interval: 2, byWeekdays: [5] },
		],
		[
			"weekdays",
			{ frequency: "weekly", interval: 1, byWeekdays: [1, 2, 3, 4, 5] },
		],
		["monthly", { frequency: "monthly", interval: 1 }],
		["every month", { frequency: "monthly", interval: 1 }],
		["every 3 months", { frequency: "monthly", interval: 3 }],
		["yearly", { frequency: "yearly", interval: 1 }],
		["annually", { frequency: "yearly", interval: 1 }],
		["every year", { frequency: "yearly", interval: 1 }],
		// verbatim LLM phrases carry the time of day — it must be stripped
		[
			"every thursday at 9pm",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		[
			"every thursday 9pm",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		[
			"thursdays at 9:30 pm",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		[
			"every tuesday and thursday at 4pm",
			{ frequency: "weekly", interval: 1, byWeekdays: [2, 4] },
		],
		["every day at 7am", { frequency: "daily", interval: 1 }],
		["daily 7am", { frequency: "daily", interval: 1 }],
		[
			"every 2 weeks at noon",
			{ frequency: "weekly", interval: 2, byWeekdays: [1] },
		],
		[
			"every thursday from 9pm to 10pm",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		[
			"every thursday evening",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		[
			"every thursday night at 9pm",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		["monthly at midnight", { frequency: "monthly", interval: 1 }],
		[
			"weekly on thursday",
			{ frequency: "weekly", interval: 1, byWeekdays: [4] },
		],
		[
			"every week on tue and thu",
			{ frequency: "weekly", interval: 1, byWeekdays: [2, 4] },
		],
	] as const)("parses %s", (text, expected) => {
		expect(parseRecurrenceText(text, anchorWeekday)).toEqual(expected);
	});

	it.each([
		"",
		"whenever",
		"every 2nd tuesday",
		"every 2nd tuesday at 9pm",
		"first monday of the month",
		"twice a day",
		"every full moon",
		"9pm",
		"every 10",
	])("returns null for %s", (text) => {
		expect(parseRecurrenceText(text, anchorWeekday)).toBeNull();
	});
});
