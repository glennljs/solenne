export type ViewMode = "month" | "week" | "day";

export type CalendarItem<TItemId extends string = string, TUserId extends string = string> = {
	_id: TItemId;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string | null;
	location?: string | null;
	primaryDateAt?: number;
	calendarAt: number;
	calendarTimeKind: "start" | "due";
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	status: string;
	ownerUserId?: TUserId;
	kidId?: string;
};

export type CalendarItemsByDate<TItem extends CalendarItem = CalendarItem> = Map<
	string,
	TItem[]
>;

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

export const addDays = (date: Date, days: number): Date =>
	new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const startOfDay = (date: Date): Date =>
	new Date(date.getFullYear(), date.getMonth(), date.getDate());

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
	return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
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
): string => {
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

export const getMondayOffset = (year: number, month: number): number =>
	(new Date(year, month, 1).getDay() + 6) % 7;

export const getDaysInMonth = (year: number, month: number): number =>
	new Date(year, month + 1, 0).getDate();

export const getMonthGridDays = (monthDate: Date): Date[] => {
	const year = monthDate.getFullYear();
	const month = monthDate.getMonth();
	const leadingDays = getMondayOffset(year, month);
	const daysInMonth = getDaysInMonth(year, month);
	const visibleDayCount =
		leadingDays + daysInMonth + ((7 - ((leadingDays + daysInMonth) % 7)) % 7);
	const firstVisibleDate = new Date(year, month, 1 - leadingDays);

	return Array.from({ length: visibleDayCount }, (_, index) =>
		addDays(firstVisibleDate, index),
	);
};

export const getVisibleRange = (
	view: ViewMode,
	monthDate: Date,
	weekDate: Date,
	dayDate: Date = weekDate,
): { rangeStart: number; rangeEnd: number } => {
	if (view === "day") {
		return {
			rangeStart: startOfDay(dayDate).getTime(),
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
			rangeStart: startOfDay(first).getTime(),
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
			rangeStart: startOfDay(first).getTime(),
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
		rangeStart: new Date(monthDate.getFullYear(), monthDate.getMonth(), 1).getTime(),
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
): { rangeStart: number; rangeEnd: number } => {
	if (view === "month") {
		return getVisibleRange(
			view,
			new Date(monthDate.getFullYear(), monthDate.getMonth() + offset, 1),
			weekDate,
			dayDate,
		);
	}

	if (view === "day") {
		return getVisibleRange(view, monthDate, weekDate, addDays(dayDate, offset));
	}

	return getVisibleRange(view, monthDate, addDays(weekDate, offset * 7), dayDate);
};

export const isSameDay = (left: Date, right: Date): boolean =>
	left.getFullYear() === right.getFullYear() &&
	left.getMonth() === right.getMonth() &&
	left.getDate() === right.getDate();

export const isSameMonth = (left: Date, right: Date): boolean =>
	left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth();

const formatTimeOfDay = (timestamp: number): string =>
	new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});

// When `day` is provided, multi-day timed items are labeled relative to the
// rendered day: start time on the first day, "All day" on fully covered middle
// days, and "Ends {time}" on the final day.
export const formatItemTime = (item: CalendarItem, day?: Date): string | null => {
	if (item.allDay) return null;
	const startDay = startOfDay(new Date(item.calendarAt));
	if (day === undefined || item.endAt === undefined) {
		return formatTimeOfDay(item.startAt ?? item.dueAt ?? item.calendarAt);
	}
	const dayStart = startOfDay(day);
	if (dayStart.getTime() <= startDay.getTime()) {
		return formatTimeOfDay(item.startAt ?? item.dueAt ?? item.calendarAt);
	}
	if (item.endAt >= addDays(dayStart, 1).getTime()) return "All day";
	return `Ends ${formatTimeOfDay(item.endAt)}`;
};

// Guards against runaway loops if an item carries a corrupt far-future endAt.
const MAX_SPANNED_DAYS = 366;

// Returns the inclusive last day an item occupies, or null when it stays within
// its start day. All-day endAt is local midnight of the inclusive final day, so
// it maps straight to a day key. Timed events store an exact end, so an end that
// lands exactly on midnight belongs to the previous day, not the day it touches.
const getSpanEndDay = (item: CalendarItem, startDay: Date): Date | null => {
	if (item.endAt === undefined) return null;
	const endReference = item.allDay ? item.endAt : item.endAt - 1;
	const endDay = startOfDay(new Date(endReference));
	if (endDay.getTime() <= startDay.getTime()) return null;
	return endDay;
};

export const groupCalendarItemsByDate = <TItem extends CalendarItem>(
	items: TItem[],
): CalendarItemsByDate<TItem> => {
	const map = new Map<string, TItem[]>();
	const pushItem = (key: string, item: TItem) => {
		const dayItems = map.get(key) ?? [];
		dayItems.push(item);
		map.set(key, dayItems);
	};
	for (const item of items) {
		const startDay = startOfDay(new Date(item.calendarAt));
		const spanEndDay = getSpanEndDay(item, startDay);
		if (spanEndDay === null) {
			pushItem(formatDateKey(startDay), item);
			continue;
		}
		// Multi-day item: surface it on every day it spans, not just its first.
		let day = startDay;
		for (
			let count = 0;
			day.getTime() <= spanEndDay.getTime() && count <= MAX_SPANNED_DAYS;
			day = addDays(day, 1), count += 1
		) {
			pushItem(formatDateKey(day), item);
		}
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
