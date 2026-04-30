import {
	CALENDAR_LEGEND_ITEM_TYPES,
	getItemType,
	getItemTypeBadgeClass,
	getItemTypeColor,
	getItemTypeDotClass,
	getItemTypeLabel,
	ITEM_TYPE_ORDER,
} from "@/lib/itemTypeConfig";
import type { CalendarItem, CalendarItemType, ViewMode } from "./calendarTypes";

export const calendarWeekdayLabels = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun",
] as const;

export const calendarWeekdayFullLabels = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday",
] as const;

export const calendarItemTypes = ITEM_TYPE_ORDER;

export const calendarLegendItemTypes = CALENDAR_LEGEND_ITEM_TYPES;

export const getCalendarItemType = (type: string): CalendarItemType => {
	return getItemType(type);
};

export const getCalendarItemTypeLabel = (type: string) =>
	getItemTypeLabel(type);

export const getCalendarItemDotClass = (type: string) =>
	getItemTypeDotClass(type);

export const getCalendarItemBadgeClass = (type: string) =>
	getItemTypeBadgeClass(type);

export const getCalendarItemColor = (type: string) => getItemTypeColor(type);

export const formatDateKey = (date: Date): string => {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
};

export const getMonthLabel = (date: Date): string =>
	date.toLocaleDateString("en-US", { month: "long", year: "numeric" });

export const getWeekDays = (date: Date): Date[] => {
	const mondayOffset = (date.getDay() + 6) % 7;
	const monday = new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate() - mondayOffset,
	);
	return Array.from(
		{ length: 7 },
		(_, index) =>
			new Date(
				monday.getFullYear(),
				monday.getMonth(),
				monday.getDate() + index,
			),
	);
};

export const getWeekLabel = (date: Date): string => {
	const days = getWeekDays(date);
	const start = days[0];
	const end = days[6];
	if (start.getMonth() === end.getMonth()) {
		return `${start.toLocaleDateString("en-US", {
			month: "long",
		})} ${start.getDate()}-${end.getDate()}, ${start.getFullYear()}`;
	}
	return `${start.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
	})} - ${end.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	})}`;
};

export const getDayLabel = (date: Date): string =>
	date.toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
		year: "numeric",
	});

export const getCalendarRangeLabel = (
	view: ViewMode,
	monthDate: Date,
	weekDate: Date,
	dayDate: Date,
) => {
	if (view === "month") return getMonthLabel(monthDate);
	if (view === "week") return getWeekLabel(weekDate);
	return getDayLabel(dayDate);
};

const getShortMonthLabel = (date: Date): string =>
	date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });

export const getCalendarShortRangeLabel = (
	view: ViewMode,
	monthDate: Date,
	weekDate: Date,
	dayDate: Date,
): string => {
	if (view === "month") return getShortMonthLabel(monthDate);
	if (view === "day") return getShortMonthLabel(dayDate);
	return getShortMonthLabel(getWeekDays(weekDate)[0]);
};

export const getMondayOffset = (year: number, month: number) =>
	(new Date(year, month, 1).getDay() + 6) % 7;

export const getDaysInMonth = (year: number, month: number) =>
	new Date(year, month + 1, 0).getDate();

export const getMonthGridDays = (monthDate: Date): Date[] => {
	const year = monthDate.getFullYear();
	const month = monthDate.getMonth();
	const leadingDays = getMondayOffset(year, month);
	const daysInMonth = getDaysInMonth(year, month);
	const visibleDayCount =
		leadingDays + daysInMonth + ((7 - ((leadingDays + daysInMonth) % 7)) % 7);
	const firstVisibleDate = new Date(year, month, 1 - leadingDays);

	return Array.from(
		{ length: visibleDayCount },
		(_, index) =>
			new Date(
				firstVisibleDate.getFullYear(),
				firstVisibleDate.getMonth(),
				firstVisibleDate.getDate() + index,
			),
	);
};

export const getVisibleRange = (
	view: ViewMode,
	monthDate: Date,
	weekDate: Date,
	dayDate: Date = weekDate,
) => {
	if (view === "day") {
		return {
			rangeStart: new Date(
				dayDate.getFullYear(),
				dayDate.getMonth(),
				dayDate.getDate(),
			).getTime(),
			rangeEnd: new Date(
				dayDate.getFullYear(),
				dayDate.getMonth(),
				dayDate.getDate(),
				23,
				59,
				59,
				999,
			).getTime(),
		};
	}
	if (view === "week") {
		const days = getWeekDays(weekDate);
		const first = days[0];
		const last = days[6];
		return {
			rangeStart: new Date(
				first.getFullYear(),
				first.getMonth(),
				first.getDate(),
			).getTime(),
			rangeEnd: new Date(
				last.getFullYear(),
				last.getMonth(),
				last.getDate(),
				23,
				59,
				59,
				999,
			).getTime(),
		};
	}
	if (view === "month") {
		const days = getMonthGridDays(monthDate);
		const first = days[0];
		const last = days[days.length - 1];
		return {
			rangeStart: new Date(
				first.getFullYear(),
				first.getMonth(),
				first.getDate(),
			).getTime(),
			rangeEnd: new Date(
				last.getFullYear(),
				last.getMonth(),
				last.getDate(),
				23,
				59,
				59,
				999,
			).getTime(),
		};
	}
	return {
		rangeStart: new Date(
			monthDate.getFullYear(),
			monthDate.getMonth(),
			1,
		).getTime(),
		rangeEnd: new Date(
			monthDate.getFullYear(),
			monthDate.getMonth() + 1,
			0,
			23,
			59,
			59,
			999,
		).getTime(),
	};
};

export const getOffsetVisibleRange = (
	view: ViewMode,
	monthDate: Date,
	weekDate: Date,
	offset: number,
	dayDate: Date = weekDate,
) => {
	if (view === "month") {
		return getVisibleRange(
			view,
			new Date(monthDate.getFullYear(), monthDate.getMonth() + offset, 1),
			weekDate,
			dayDate,
		);
	}

	if (view === "day") {
		return getVisibleRange(
			view,
			monthDate,
			weekDate,
			new Date(
				dayDate.getFullYear(),
				dayDate.getMonth(),
				dayDate.getDate() + offset,
			),
		);
	}

	return getVisibleRange(
		view,
		monthDate,
		new Date(
			weekDate.getFullYear(),
			weekDate.getMonth(),
			weekDate.getDate() + offset * 7,
		),
		dayDate,
	);
};

export const isSameDay = (left: Date, right: Date) =>
	left.getFullYear() === right.getFullYear() &&
	left.getMonth() === right.getMonth() &&
	left.getDate() === right.getDate();

export const formatItemTime = (item: CalendarItem) => {
	if (item.allDay) return null;
	const timestamp = item.startAt ?? item.dueAt ?? item.calendarAt;
	return new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});
};

export const groupCalendarItemsByDate = (items: CalendarItem[]) => {
	const map = new Map<string, CalendarItem[]>();
	for (const item of items) {
		const key = formatDateKey(new Date(item.calendarAt));
		const dayItems = map.get(key) ?? [];
		dayItems.push(item);
		map.set(key, dayItems);
	}
	for (const dayItems of map.values()) {
		dayItems.sort(
			(left, right) =>
				left.calendarAt - right.calendarAt ||
				(left.startAt ?? left.dueAt ?? Number.POSITIVE_INFINITY) -
					(right.startAt ?? right.dueAt ?? Number.POSITIVE_INFINITY),
		);
	}
	return map;
};
