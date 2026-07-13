import { describe, expect, test } from "vitest";
import {
	addDays,
	formatDateKey,
	formatItemTime,
	getCalendarRangeLabel,
	getCalendarShortRangeLabel,
	getDayLabel,
	getDaysInMonth,
	getMonthLabel,
	getMonthGridDays,
	getOffsetVisibleRange,
	getWeekLabel,
	getWeekDays,
	getVisibleRange,
	groupCalendarItemsByDate,
	isSameDay,
	isSameMonth,
	startOfDay,
	type CalendarItem,
} from "./index";

const item = (overrides: Partial<CalendarItem> = {}): CalendarItem => ({
	_id: overrides._id ?? "item",
	actionability: "action",
	type: "task",
	title: "School form",
	calendarAt: new Date(2026, 4, 19, 9, 0).getTime(),
	calendarTimeKind: "due",
	status: "active",
	...overrides,
});

describe("@solenne/calendar", () => {
	test("uses Monday-start weeks for calendar views", () => {
		const days = getWeekDays(new Date(2026, 4, 21));

		expect(days.map(formatDateKey)).toEqual([
			"2026-05-18",
			"2026-05-19",
			"2026-05-20",
			"2026-05-21",
			"2026-05-22",
			"2026-05-23",
			"2026-05-24",
		]);
	});

	test("labels month, week, and day ranges for desktop and mobile headers", () => {
		const may = new Date(2026, 4, 19);
		const crossMonthWeek = new Date(2026, 4, 1);

		expect(getMonthLabel(may)).toBe("May 2026");
		expect(getWeekLabel(may)).toBe("May 18-24, 2026");
		expect(getWeekLabel(crossMonthWeek)).toBe("Apr 27 - May 3, 2026");
		expect(getDayLabel(may)).toBe("Tuesday, May 19, 2026");
		expect(getCalendarRangeLabel("month", may, crossMonthWeek, may)).toBe(
			"May 2026",
		);
		expect(getCalendarRangeLabel("week", may, crossMonthWeek, may)).toBe(
			"Apr 27 - May 3, 2026",
		);
		expect(getCalendarRangeLabel("day", may, crossMonthWeek, may)).toBe(
			"Tuesday, May 19, 2026",
		);
		expect(getCalendarShortRangeLabel("month", may, crossMonthWeek, may)).toBe(
			"May 26",
		);
		expect(getCalendarShortRangeLabel("week", may, crossMonthWeek, may)).toBe(
			"Apr 26",
		);
		expect(getCalendarShortRangeLabel("day", may, crossMonthWeek, may)).toBe(
			"May 26",
		);
	});

	test("includes adjacent visible days in month ranges", () => {
		const gridDays = getMonthGridDays(new Date(2026, 4, 1));
		const range = getVisibleRange(
			"month",
			new Date(2026, 4, 1),
			new Date(2026, 4, 19),
			new Date(2026, 4, 19),
		);

		expect(gridDays.map(formatDateKey).slice(0, 3)).toEqual([
			"2026-04-27",
			"2026-04-28",
			"2026-04-29",
		]);
		expect(formatDateKey(new Date(range.rangeStart))).toBe("2026-04-27");
		expect(formatDateKey(new Date(range.rangeEnd))).toBe("2026-05-31");
	});

	test("returns exact day and week visible ranges for data fetching", () => {
		const dayDate = new Date(2026, 4, 19, 15, 30);
		const weekDate = new Date(2026, 4, 21);

		const dayRange = getVisibleRange(
			"day",
			new Date(2026, 4, 1),
			weekDate,
			dayDate,
		);
		const weekRange = getVisibleRange(
			"week",
			new Date(2026, 4, 1),
			weekDate,
			dayDate,
		);

		expect(new Date(dayRange.rangeStart)).toEqual(new Date(2026, 4, 19));
		expect(new Date(dayRange.rangeEnd)).toEqual(
			new Date(2026, 4, 19, 23, 59, 59, 999),
		);
		expect(formatDateKey(new Date(weekRange.rangeStart))).toBe("2026-05-18");
		expect(formatDateKey(new Date(weekRange.rangeEnd))).toBe("2026-05-24");
	});

	test("offsets visible ranges by the active view", () => {
		const monthDate = new Date(2026, 4, 1);
		const weekDate = new Date(2026, 4, 19);
		const dayDate = new Date(2026, 4, 19);

		expect(
			formatDateKey(
				new Date(
					getOffsetVisibleRange("month", monthDate, weekDate, 1, dayDate)
						.rangeStart,
				),
			),
		).toBe("2026-06-01");
		expect(
			formatDateKey(
				new Date(
					getOffsetVisibleRange("week", monthDate, weekDate, 1, dayDate)
						.rangeStart,
				),
			),
		).toBe("2026-05-25");
		expect(
			formatDateKey(
				new Date(
					getOffsetVisibleRange("day", monthDate, weekDate, 1, dayDate)
						.rangeStart,
				),
			),
		).toBe("2026-05-20");
	});

	test("groups visible items by calendar date and sorts them by time", () => {
		const late = item({
			_id: "late",
			calendarAt: new Date(2026, 4, 19, 17, 0).getTime(),
			startAt: new Date(2026, 4, 19, 17, 0).getTime(),
			calendarTimeKind: "start",
		});
		const early = item({
			_id: "early",
			calendarAt: new Date(2026, 4, 19, 8, 0).getTime(),
			dueAt: new Date(2026, 4, 19, 8, 0).getTime(),
		});

		const grouped = groupCalendarItemsByDate([late, early]);

		expect(grouped.get("2026-05-19")?.map(({ _id }) => _id)).toEqual([
			"early",
			"late",
		]);
	});

	test("sorts items with identical calendar dates by their specific start or due time", () => {
		const schoolRun = item({
			_id: "school-run",
			calendarAt: new Date(2026, 4, 19).getTime(),
			startAt: new Date(2026, 4, 19, 7, 45).getTime(),
			calendarTimeKind: "start",
		});
		const payment = item({
			_id: "payment",
			calendarAt: new Date(2026, 4, 19).getTime(),
			dueAt: new Date(2026, 4, 19, 9, 0).getTime(),
			calendarTimeKind: "due",
		});
		const untimed = item({
			_id: "untimed",
			calendarAt: new Date(2026, 4, 19).getTime(),
		});

		const grouped = groupCalendarItemsByDate([untimed, payment, schoolRun]);

		expect(grouped.get("2026-05-19")?.map(({ _id }) => _id)).toEqual([
			"school-run",
			"payment",
			"untimed",
		]);
	});

	test("surfaces multi-day all-day items on every day they span", () => {
		const trip = item({
			_id: "trip",
			calendarAt: new Date(2026, 4, 19).getTime(),
			startAt: new Date(2026, 4, 19).getTime(),
			endAt: new Date(2026, 4, 21).getTime(),
			allDay: true,
			calendarTimeKind: "start",
		});

		const grouped = groupCalendarItemsByDate([trip]);

		expect(grouped.get("2026-05-19")?.map(({ _id }) => _id)).toEqual(["trip"]);
		expect(grouped.get("2026-05-20")?.map(({ _id }) => _id)).toEqual(["trip"]);
		expect(grouped.get("2026-05-21")?.map(({ _id }) => _id)).toEqual(["trip"]);
		expect(grouped.get("2026-05-22")).toBeUndefined();
	});

	test("spans timed multi-day items without bleeding past a midnight end", () => {
		const conference = item({
			_id: "conference",
			calendarAt: new Date(2026, 4, 19, 14, 0).getTime(),
			startAt: new Date(2026, 4, 19, 14, 0).getTime(),
			endAt: new Date(2026, 4, 21, 0, 0).getTime(),
			calendarTimeKind: "start",
		});

		const grouped = groupCalendarItemsByDate([conference]);

		expect(grouped.get("2026-05-19")?.map(({ _id }) => _id)).toEqual([
			"conference",
		]);
		expect(grouped.get("2026-05-20")?.map(({ _id }) => _id)).toEqual([
			"conference",
		]);
		expect(grouped.get("2026-05-21")).toBeUndefined();
	});

	test("hides times for all-day items while formatting timed items", () => {
		expect(formatItemTime(item({ allDay: true }))).toBeNull();
		expect(
			formatItemTime(
				item({
					startAt: new Date(2026, 4, 19, 7, 5).getTime(),
					calendarTimeKind: "start",
				}),
			),
		).toBe("7:05 AM");
		expect(
			formatItemTime(
				item({
					dueAt: new Date(2026, 4, 19, 16, 30).getTime(),
					calendarTimeKind: "due",
				}),
			),
		).toBe("4:30 PM");
		expect(
			formatItemTime(
				item({ calendarAt: new Date(2026, 4, 19, 18).getTime() }),
			),
		).toBe("6:00 PM");
	});

	test("labels multi-day timed items relative to the rendered day", () => {
		const festival = item({
			calendarAt: new Date(2026, 6, 23, 12, 0).getTime(),
			startAt: new Date(2026, 6, 23, 12, 0).getTime(),
			endAt: new Date(2026, 6, 26, 9, 0).getTime(),
			calendarTimeKind: "start",
		});

		expect(formatItemTime(festival, new Date(2026, 6, 23))).toBe("12:00 PM");
		expect(formatItemTime(festival, new Date(2026, 6, 24))).toBe("All day");
		expect(formatItemTime(festival, new Date(2026, 6, 25))).toBe("All day");
		expect(formatItemTime(festival, new Date(2026, 6, 26))).toBe(
			"Ends 9:00 AM",
		);
	});

	test("labels a fully covered final day as all-day when the item ends at midnight", () => {
		const conference = item({
			calendarAt: new Date(2026, 4, 19, 14, 0).getTime(),
			startAt: new Date(2026, 4, 19, 14, 0).getTime(),
			endAt: new Date(2026, 4, 21, 0, 0).getTime(),
			calendarTimeKind: "start",
		});

		expect(formatItemTime(conference, new Date(2026, 4, 19))).toBe("2:00 PM");
		expect(formatItemTime(conference, new Date(2026, 4, 20))).toBe("All day");
	});

	test("keeps per-day labels unchanged for single-day and all-day items", () => {
		const singleDay = item({
			calendarAt: new Date(2026, 4, 19, 9, 0).getTime(),
			startAt: new Date(2026, 4, 19, 9, 0).getTime(),
			endAt: new Date(2026, 4, 19, 10, 30).getTime(),
			calendarTimeKind: "start",
		});
		const trip = item({
			calendarAt: new Date(2026, 4, 19).getTime(),
			startAt: new Date(2026, 4, 19).getTime(),
			endAt: new Date(2026, 4, 21).getTime(),
			allDay: true,
			calendarTimeKind: "start",
		});

		expect(formatItemTime(singleDay, new Date(2026, 4, 19))).toBe("9:00 AM");
		expect(formatItemTime(trip, new Date(2026, 4, 19))).toBeNull();
		expect(formatItemTime(trip, new Date(2026, 4, 20))).toBeNull();
		expect(formatItemTime(trip, new Date(2026, 4, 21))).toBeNull();
	});

	test("compares dates by calendar day and month boundaries", () => {
		const lateTuesday = new Date(2026, 4, 19, 23, 59);
		const earlyTuesday = new Date(2026, 4, 19, 1, 0);
		const wednesday = addDays(earlyTuesday, 1);

		expect(startOfDay(lateTuesday)).toEqual(new Date(2026, 4, 19));
		expect(getDaysInMonth(2026, 1)).toBe(28);
		expect(isSameDay(lateTuesday, earlyTuesday)).toBe(true);
		expect(isSameDay(lateTuesday, wednesday)).toBe(false);
		expect(isSameMonth(lateTuesday, wednesday)).toBe(true);
		expect(isSameMonth(lateTuesday, new Date(2026, 5, 1))).toBe(false);
	});
});
