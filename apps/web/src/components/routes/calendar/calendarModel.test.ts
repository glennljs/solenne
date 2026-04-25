import type { Id } from "@convex/_generated/dataModel";
import { describe, expect, test } from "vitest";
import {
	formatDateKey,
	getMonthGridDays,
	getOffsetVisibleRange,
	getVisibleRange,
	groupCalendarItemsByDate,
} from "./calendarModel";
import type { CalendarItem } from "./calendarTypes";

const makeCalendarItem = (
	id: string,
	overrides: Partial<CalendarItem>,
): CalendarItem => ({
	_id: id as Id<"items">,
	actionability: "action",
	type: "task",
	title: id,
	calendarAt: new Date(2026, 3, 10, 12).getTime(),
	calendarTimeKind: "start",
	status: "new",
	...overrides,
});

describe("calendarModel", () => {
	test("groups items by calendar date and sorts each day by calendar time", () => {
		const morning = new Date(2026, 3, 10, 9).getTime();
		const afternoon = new Date(2026, 3, 10, 15).getTime();
		const tomorrow = new Date(2026, 3, 11, 8).getTime();

		const groupedItems = groupCalendarItemsByDate([
			makeCalendarItem("afternoon", { calendarAt: afternoon }),
			makeCalendarItem("tomorrow", { calendarAt: tomorrow }),
			makeCalendarItem("morning", { calendarAt: morning }),
		]);

		expect(
			groupedItems
				.get(formatDateKey(new Date(morning)))
				?.map((item) => item.title),
		).toEqual(["morning", "afternoon"]);
		expect(
			groupedItems.get(formatDateKey(new Date(tomorrow)))?.[0]?.title,
		).toBe("tomorrow");
	});

	test("returns calendar-grid month and monday-start week ranges", () => {
		const monthDate = new Date(2026, 3, 15);
		const weekDate = new Date(2026, 3, 15);

		const monthRange = getVisibleRange("month", monthDate, weekDate);
		const weekRange = getVisibleRange("week", monthDate, weekDate);

		expect(formatDateKey(new Date(monthRange.rangeStart))).toBe("2026-03-30");
		expect(formatDateKey(new Date(monthRange.rangeEnd))).toBe("2026-05-03");
		expect(formatDateKey(new Date(weekRange.rangeStart))).toBe("2026-04-13");
		expect(formatDateKey(new Date(weekRange.rangeEnd))).toBe("2026-04-19");
	});

	test("returns spillover days for a month grid", () => {
		const days = getMonthGridDays(new Date(2026, 3, 1));

		expect(days).toHaveLength(35);
		expect(formatDateKey(days[0])).toBe("2026-03-30");
		expect(formatDateKey(days[2])).toBe("2026-04-01");
		expect(formatDateKey(days[days.length - 1])).toBe("2026-05-03");
	});

	test("returns adjacent month and week ranges for prefetching", () => {
		const monthDate = new Date(2026, 3, 1);
		const weekDate = new Date(2026, 3, 15);

		const nextMonthRange = getOffsetVisibleRange(
			"month",
			monthDate,
			weekDate,
			1,
		);
		const previousWeekRange = getOffsetVisibleRange(
			"week",
			monthDate,
			weekDate,
			-1,
		);

		expect(formatDateKey(new Date(nextMonthRange.rangeStart))).toBe(
			"2026-04-27",
		);
		expect(formatDateKey(new Date(nextMonthRange.rangeEnd))).toBe("2026-05-31");
		expect(formatDateKey(new Date(previousWeekRange.rangeStart))).toBe(
			"2026-04-06",
		);
		expect(formatDateKey(new Date(previousWeekRange.rangeEnd))).toBe(
			"2026-04-12",
		);
	});
});
