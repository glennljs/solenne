import type { WidgetDay, WidgetSnapshot } from "@convex/widget";

import type {
	SolenneTodayWidgetProps,
	SolenneTodayWidgetRow,
} from "./SolenneTodayWidget";

export type TodayWidgetTimelineEntry = {
	date: Date;
	props: SolenneTodayWidgetProps;
};

const MAX_MEDIUM_ROWS = 4;
const DEFAULT_EVENT_DURATION_MS = 30 * 60 * 1000;

// Day-boundary math mirrors convex/lib/localDay.ts: the server buckets the
// snapshot by the *household* timezone, so the widget must roll over on the
// same boundary — not the device's. Metro cannot import convex runtime
// modules from apps/mobile (see src/convex/api.ts), hence the local copies.
const getLocalDateParts = (timestamp: number, timezone: string) => {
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

const getTimezoneOffset = (timestamp: number, timezone: string) => {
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

const getLocalTimeAsUtc = (
	parts: { year: number; month: number; day: number },
	timezone: string,
) => {
	const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day);
	const offset = getTimezoneOffset(utcGuess, timezone);
	return utcGuess - offset;
};

const getStartOfNextLocalDay = (timestamp: number, timezone: string) => {
	const parts = getLocalDateParts(timestamp, timezone);
	return getLocalTimeAsUtc(
		{ year: parts.year, month: parts.month, day: parts.day + 1 },
		timezone,
	);
};

const toDateKey = (timestamp: number, timezone: string) => {
	const parts = getLocalDateParts(timestamp, timezone);
	const pad = (value: number) => String(value).padStart(2, "0");
	return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
};

const formatTime = (timestamp: number, timezone: string) =>
	new Intl.DateTimeFormat(undefined, {
		timeZone: timezone,
		hour: "numeric",
		minute: "2-digit",
	}).format(new Date(timestamp));

const formatDateLabel = (timestamp: number, timezone: string) =>
	new Intl.DateTimeFormat(undefined, {
		timeZone: timezone,
		weekday: "short",
		month: "short",
		day: "numeric",
	}).format(new Date(timestamp));

const eventActiveUntil = (event: WidgetDay["events"][number]) =>
	event.endAt ?? event.startAt + DEFAULT_EVENT_DURATION_MS;

const buildDayProps = (
	day: WidgetDay,
	at: number,
	snapshot: WidgetSnapshot,
): SolenneTodayWidgetProps => {
	const timezone = snapshot.timezone;
	const eventRows: SolenneTodayWidgetRow[] = day.events
		.filter((event) => event.allDay || eventActiveUntil(event) > at)
		.map((event) => ({
			kind: "event",
			title: event.title,
			timeLabel: event.allDay ? "All day" : formatTime(event.startAt, timezone),
			overdue: false,
			mine: event.mine,
			url: "solenne://calendar",
		}));
	const dueRows: SolenneTodayWidgetRow[] = day.due.map((due) => ({
		kind: "due",
		title: due.title,
		timeLabel: due.overdue
			? "Overdue"
			: due.allDay
				? "Due"
				: formatTime(due.dueAt, timezone),
		overdue: due.overdue,
		mine: due.mine,
		url: `solenne://inbox?itemId=${due.id}`,
	}));
	const rows = [...eventRows, ...dueRows];

	return {
		state: "ready",
		dateLabel: formatDateLabel(at, timezone),
		inboxCount: snapshot.inbox.count,
		rows: rows.slice(0, MAX_MEDIUM_ROWS),
		...(rows[0]
			? { nextUp: { timeLabel: rows[0].timeLabel, title: rows[0].title } }
			: {}),
		extraCount: Math.max(0, rows.length - 1),
	};
};

const staleProps = (): SolenneTodayWidgetProps => ({
	state: "stale",
	dateLabel: "",
	inboxCount: 0,
	rows: [],
	extraCount: 0,
});

/**
 * Builds the full WidgetKit timeline from one snapshot:
 * - an entry for now,
 * - an entry at each event end today (so "next up" advances on its own),
 * - an entry at local midnight that promotes tomorrow's data to today,
 * - a final stale entry once the snapshot has nothing left to say.
 *
 * Days are matched by dateKey rather than position so a snapshot generated
 * yesterday (app not opened since) still renders the right day, and degrades
 * to the stale state instead of presenting old data as today.
 */
export const buildTodayWidgetTimeline = (
	snapshot: WidgetSnapshot,
	now: number,
): TodayWidgetTimelineEntry[] => {
	const timezone = snapshot.timezone;
	const midnight = getStartOfNextLocalDay(now, timezone);
	const dayAfterMidnight = getStartOfNextLocalDay(midnight, timezone);
	const todayKey = toDateKey(now, timezone);
	const tomorrowKey = toDateKey(midnight, timezone);
	const dayByKey = new Map(snapshot.days.map((day) => [day.dateKey, day]));
	const today = dayByKey.get(todayKey);
	const tomorrow = dayByKey.get(tomorrowKey);

	const entries: TodayWidgetTimelineEntry[] = [];

	if (today) {
		entries.push({
			date: new Date(now),
			props: buildDayProps(today, now, snapshot),
		});
		const boundaries = [
			...new Set(
				today.events
					.filter((event) => !event.allDay)
					.map(eventActiveUntil)
					.filter((until) => until > now && until < midnight),
			),
		].sort((a, b) => a - b);
		for (const boundary of boundaries) {
			entries.push({
				date: new Date(boundary),
				props: buildDayProps(today, boundary, snapshot),
			});
		}
	} else {
		entries.push({ date: new Date(now), props: staleProps() });
	}

	if (tomorrow) {
		entries.push({
			date: new Date(midnight),
			props: buildDayProps(tomorrow, midnight, snapshot),
		});
		entries.push({ date: new Date(dayAfterMidnight), props: staleProps() });
	} else if (today) {
		entries.push({ date: new Date(midnight), props: staleProps() });
	}

	return entries;
};
