/**
 * Returns 42 Date objects representing a 6-week calendar grid for the given month.
 * Starts on Sunday.
 */
export function getCalendarDays(year: number, month: number): Date[] {
	const firstOfMonth = new Date(year, month, 1);
	const startDay = firstOfMonth.getDay(); // 0 = Sunday
	const gridStart = new Date(year, month, 1 - startDay);

	const days: Date[] = [];
	for (let i = 0; i < 42; i++) {
		days.push(
			new Date(
				gridStart.getFullYear(),
				gridStart.getMonth(),
				gridStart.getDate() + i,
			),
		);
	}
	return days;
}

export function isSameDay(a: Date, b: Date): boolean {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

export function formatDateKey(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

export function getMonthLabel(date: Date): string {
	return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/**
 * Returns epoch ms range covering the full 6-week calendar grid for a given month.
 */
export function getMonthVisibleRange(
	year: number,
	month: number,
): { rangeStart: number; rangeEnd: number } {
	const days = getCalendarDays(year, month);
	const first = days[0];
	const last = days[days.length - 1];
	return {
		rangeStart: new Date(
			first.getFullYear(),
			first.getMonth(),
			first.getDate(),
			0,
			0,
			0,
			0,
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

/**
 * Returns 7 Date objects for the week containing the given date (Sunday start).
 */
export function getWeekDays(date: Date): Date[] {
	const day = date.getDay(); // 0 = Sunday
	const sunday = new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate() - day,
	);
	const days: Date[] = [];
	for (let i = 0; i < 7; i++) {
		days.push(
			new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i),
		);
	}
	return days;
}

/**
 * Returns epoch ms range for the week containing the given date.
 */
export function getWeekVisibleRange(date: Date): {
	rangeStart: number;
	rangeEnd: number;
} {
	const days = getWeekDays(date);
	return {
		rangeStart: new Date(
			days[0].getFullYear(),
			days[0].getMonth(),
			days[0].getDate(),
			0,
			0,
			0,
			0,
		).getTime(),
		rangeEnd: new Date(
			days[6].getFullYear(),
			days[6].getMonth(),
			days[6].getDate(),
			23,
			59,
			59,
			999,
		).getTime(),
	};
}

export function getWeekLabel(date: Date): string {
	const days = getWeekDays(date);
	const start = days[0];
	const end = days[6];
	const sameMonth = start.getMonth() === end.getMonth();
	if (sameMonth) {
		return `${start.toLocaleDateString("en-US", { month: "long" })} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`;
	}
	const sameYear = start.getFullYear() === end.getFullYear();
	if (sameYear) {
		return `${start.toLocaleDateString("en-US", { month: "short" })} ${start.getDate()} – ${end.toLocaleDateString("en-US", { month: "short" })} ${end.getDate()}, ${start.getFullYear()}`;
	}
	return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}
