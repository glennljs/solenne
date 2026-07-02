import { DAY_MS } from "@solenne/constants";

export const getSafeTimezone = (timezone: string | undefined) => {
	const fallback = "UTC";
	const candidate = timezone || fallback;
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: candidate });
		return candidate;
	} catch {
		return fallback;
	}
};

export const getLocalDateParts = (timestamp: number, timezone: string) => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	return {
		year: Number(values.year),
		month: Number(values.month),
		day: Number(values.day),
	};
};

export const getTimezoneOffset = (timestamp: number, timezone: string) => {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	const localAsUtc = Date.UTC(
		Number(values.year),
		Number(values.month) - 1,
		Number(values.day),
		Number(values.hour),
		Number(values.minute),
		Number(values.second),
	);
	return localAsUtc - timestamp;
};

export const getLocalTimeAsUtc = (
	parts: { year: number; month: number; day: number },
	timezone: string,
) => {
	const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day);
	const offset = getTimezoneOffset(utcGuess, timezone);
	return utcGuess - offset;
};

export const getStartOfLocalDay = (timestamp: number, timezone: string) =>
	getLocalTimeAsUtc(getLocalDateParts(timestamp, timezone), timezone);

export const getEndOfLocalDay = (timestamp: number, timezone: string) => {
	const parts = getLocalDateParts(timestamp, timezone);
	return (
		getLocalTimeAsUtc(
			{ year: parts.year, month: parts.month, day: parts.day + 1 },
			timezone,
		) - 1
	);
};

export type SnoozePreset = "tomorrow" | "nextWeek";

export const computeSnoozeDueAt = (args: {
	preset: SnoozePreset;
	now: number;
	timezone: string;
	currentDueAt?: number;
	currentAllDay?: boolean;
}): { dueAt: number; allDay: boolean } => {
	const days = args.preset === "tomorrow" ? 1 : 7;
	const targetDayStart = getStartOfLocalDay(
		args.now + days * DAY_MS,
		args.timezone,
	);
	const hasTimedDue =
		args.currentDueAt !== undefined && args.currentAllDay !== true;
	if (!hasTimedDue || args.currentDueAt === undefined) {
		// Undated and all-day items land on the target day as all-day due dates.
		return { dueAt: targetDayStart, allDay: true };
	}
	// Timed due dates keep their local time-of-day on the new day.
	const offsetWithinDay =
		args.currentDueAt - getStartOfLocalDay(args.currentDueAt, args.timezone);
	return { dueAt: targetDayStart + offsetWithinDay, allDay: false };
};
