// Recurrence rule engine for Solenne series items.
//
// All rule math operates on local wall-clock dates ("YYYY-MM-DD" strings) so
// DST transitions can never shift which day an occurrence lands on. Epoch
// timestamps only appear at the edges, converted through an IANA timezone
// using the same Intl offset-probe technique as convex/lib/localDay.ts.

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

/** Client-facing rule shape: anchor and timing are derived server-side. */
export type RecurrenceRuleArg = {
	frequency: RecurrenceFrequency;
	interval: number;
	/** 0=Sun..6=Sat. Weekly only; defaults to the anchor date's weekday. */
	byWeekdays?: number[];
	/** Local "YYYY-MM-DD", inclusive. */
	untilDate?: string;
	/** Total occurrence slots for the series. */
	count?: number;
};

/** Full rule as stored on a series: arg shape plus the derived anchor. */
export type RecurrenceRule = RecurrenceRuleArg & {
	/** Local "YYYY-MM-DD" of the first occurrence. */
	anchorDate: string;
};

export type SeriesTimingKind = "due" | "start" | "range";

export type SeriesTiming = {
	timingKind: SeriesTimingKind;
	allDay: boolean;
	/** Local minutes from midnight for dueAt/startAt when not all-day. */
	timeOfDayMinutes?: number;
	/** Timed range: endAt - startAt in minutes. */
	durationMinutes?: number;
	/** All-day range: whole local days spanned by endAt (0 = same day). */
	durationDays?: number;
};

export type OccurrenceTiming = {
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
};

export const RECURRENCE_HORIZON_DAYS = 90;
export const MAX_RECURRENCE_INTERVAL = 99;
export const MAX_RECURRENCE_COUNT = 730;
export const RECURRENCE_FREQUENCIES: RecurrenceFrequency[] = [
	"daily",
	"weekly",
	"monthly",
	"yearly",
];

const MINUTE_MS = 60_000;
const MAX_EXPANSION_ITERATIONS = 10_000;
const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
];

type LocalDateParts = { year: number; month: number; day: number };

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const getDaysInMonth = (year: number, month: number) =>
	new Date(Date.UTC(year, month, 0)).getUTCDate();

export const parseLocalDate = (date: string): LocalDateParts | null => {
	const match = LOCAL_DATE_PATTERN.exec(date);
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (month < 1 || month > 12) return null;
	if (day < 1 || day > getDaysInMonth(year, month)) return null;
	return { year, month, day };
};

const pad2 = (value: number) => String(value).padStart(2, "0");

export const formatLocalDate = (parts: LocalDateParts): string =>
	`${String(parts.year).padStart(4, "0")}-${pad2(parts.month)}-${pad2(parts.day)}`;

const toUtcMidnight = (parts: LocalDateParts) =>
	Date.UTC(parts.year, parts.month - 1, parts.day);

const fromUtcMidnight = (timestamp: number): LocalDateParts => {
	const value = new Date(timestamp);
	return {
		year: value.getUTCFullYear(),
		month: value.getUTCMonth() + 1,
		day: value.getUTCDate(),
	};
};

export const addDaysToLocalDate = (date: string, days: number): string => {
	const parts = parseLocalDate(date);
	if (!parts) throw new Error(`Invalid local date: ${date}`);
	return formatLocalDate(
		fromUtcMidnight(toUtcMidnight(parts) + days * 86_400_000),
	);
};

/** Whole days from `from` to `to` (positive when `to` is later). */
export const diffLocalDays = (from: string, to: string): number => {
	const fromParts = parseLocalDate(from);
	const toParts = parseLocalDate(to);
	if (!fromParts || !toParts) throw new Error("Invalid local date");
	return Math.round(
		(toUtcMidnight(toParts) - toUtcMidnight(fromParts)) / 86_400_000,
	);
};

/** 0=Sun..6=Sat for a local "YYYY-MM-DD" date. */
export const getLocalWeekday = (date: string): number => {
	const parts = parseLocalDate(date);
	if (!parts) throw new Error(`Invalid local date: ${date}`);
	return new Date(toUtcMidnight(parts)).getUTCDay();
};

// --- timezone conversion (Intl offset probe, mirrors convex/lib/localDay.ts) ---

const getTimezoneOffsetMs = (timestamp: number, timezone: string) => {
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

/** Epoch ms for a local wall-clock date + minutes-from-midnight in `timezone`. */
export const localDateTimeToEpoch = (
	date: string,
	minutes: number,
	timezone: string,
): number => {
	const parts = parseLocalDate(date);
	if (!parts) throw new Error(`Invalid local date: ${date}`);
	const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day, 0, minutes);
	return utcGuess - getTimezoneOffsetMs(utcGuess, timezone);
};

export const epochToLocalDate = (
	timestamp: number,
	timezone: string,
): string => {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	return `${values.year}-${values.month}-${values.day}`;
};

const getLocalMinutesOfDay = (timestamp: number, timezone: string): number => {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	return Number(values.hour) * 60 + Number(values.minute);
};

// --- expansion ---

const resolveWeekdays = (rule: RecurrenceRule): number[] => {
	if (rule.frequency !== "weekly") return [];
	const weekdays = rule.byWeekdays?.length
		? [...new Set(rule.byWeekdays)].sort((a, b) => a - b)
		: [getLocalWeekday(rule.anchorDate)];
	return weekdays;
};

/**
 * Occurrence dates of `rule` strictly after `afterDate` and at most `toDate`
 * (both local "YYYY-MM-DD"), in order. Months/years lacking the anchor's day
 * (Jan 31 -> Feb, Feb 29 -> non-leap years) are skipped, matching RFC 5545.
 * `alreadyGeneratedCount` enforces the rule's `count` across batched runs.
 */
export const expandOccurrenceDates = (
	rule: RecurrenceRule,
	options: {
		afterDate: string;
		toDate: string;
		alreadyGeneratedCount: number;
		limit?: number;
	},
): string[] => {
	const interval = Math.max(1, Math.floor(rule.interval));
	const bound =
		rule.untilDate && rule.untilDate < options.toDate
			? rule.untilDate
			: options.toDate;
	const remainingBudget =
		rule.count === undefined
			? Number.POSITIVE_INFINITY
			: rule.count - options.alreadyGeneratedCount;
	const limit = options.limit ?? Number.POSITIVE_INFINITY;
	const results: string[] = [];
	if (bound < rule.anchorDate || remainingBudget <= 0 || limit <= 0) {
		return results;
	}

	const emit = (date: string): boolean => {
		if (date > bound) return false;
		if (date > options.afterDate) results.push(date);
		return results.length < Math.min(remainingBudget, limit);
	};

	const anchor = parseLocalDate(rule.anchorDate);
	if (!anchor) throw new Error(`Invalid anchor date: ${rule.anchorDate}`);

	if (rule.frequency === "daily") {
		for (let step = 0; step < MAX_EXPANSION_ITERATIONS; step += 1) {
			const date = addDaysToLocalDate(rule.anchorDate, step * interval);
			if (date > bound) break;
			if (!emit(date)) break;
		}
		return results;
	}

	if (rule.frequency === "weekly") {
		const weekdays = resolveWeekdays(rule);
		// Monday-based weeks to match the calendar package's grid.
		const anchorMonday = addDaysToLocalDate(
			rule.anchorDate,
			-((getLocalWeekday(rule.anchorDate) + 6) % 7),
		);
		outer: for (let week = 0; week < MAX_EXPANSION_ITERATIONS; week += 1) {
			const weekStart = addDaysToLocalDate(anchorMonday, week * interval * 7);
			if (weekStart > bound) break;
			for (let offset = 0; offset < 7; offset += 1) {
				const date = addDaysToLocalDate(weekStart, offset);
				// Monday-start week: offset 0=Mon(1) .. 5=Sat(6), 6=Sun(0).
				const weekday = offset === 6 ? 0 : offset + 1;
				if (!weekdays.includes(weekday) || date < rule.anchorDate) continue;
				if (date > bound) break outer;
				if (!emit(date)) break outer;
			}
		}
		return results;
	}

	if (rule.frequency === "monthly") {
		for (let step = 0; step < MAX_EXPANSION_ITERATIONS; step += 1) {
			const monthIndex = anchor.month - 1 + step * interval;
			const year = anchor.year + Math.floor(monthIndex / 12);
			const month = (monthIndex % 12) + 1;
			if (formatLocalDate({ year, month, day: 1 }) > bound) break;
			if (anchor.day > getDaysInMonth(year, month)) continue;
			if (!emit(formatLocalDate({ year, month, day: anchor.day }))) break;
		}
		return results;
	}

	for (let step = 0; step < MAX_EXPANSION_ITERATIONS; step += 1) {
		const year = anchor.year + step * interval;
		if (formatLocalDate({ year, month: anchor.month, day: 1 }) > bound) break;
		if (anchor.day > getDaysInMonth(year, anchor.month)) continue;
		if (!emit(formatLocalDate({ year, month: anchor.month, day: anchor.day })))
			break;
	}
	return results;
};

// --- timing templates ---

/**
 * Concrete item timestamps for one occurrence of a series timing template.
 * `allDay` mirrors the app's normalized `true | undefined` convention.
 */
export const buildOccurrenceTiming = (
	timing: SeriesTiming,
	occurrenceDate: string,
	timezone: string,
): OccurrenceTiming => {
	const allDay = timing.allDay ? true : undefined;
	const minutes = timing.allDay ? 0 : (timing.timeOfDayMinutes ?? 0);
	const primaryAt = localDateTimeToEpoch(occurrenceDate, minutes, timezone);
	if (timing.timingKind === "due") {
		return { dueAt: primaryAt, allDay };
	}
	if (timing.timingKind === "start") {
		return { startAt: primaryAt, allDay };
	}
	const endAt = timing.allDay
		? localDateTimeToEpoch(
				addDaysToLocalDate(occurrenceDate, timing.durationDays ?? 0),
				0,
				timezone,
			)
		: primaryAt + (timing.durationMinutes ?? 0) * MINUTE_MS;
	return { startAt: primaryAt, endAt, allDay };
};

/**
 * Inverse of buildOccurrenceTiming at series-creation time: derive the reusable
 * timing template + anchor date from a concrete item payload. Returns null when
 * the payload is undated (recurrence requires a date).
 */
export const deriveSeriesTiming = (
	payload: {
		dueAt?: number | null;
		startAt?: number | null;
		endAt?: number | null;
		allDay?: boolean | null;
	},
	timezone: string,
): { timing: SeriesTiming; anchorDate: string } | null => {
	const allDay = payload.allDay === true;
	if (payload.dueAt !== null && payload.dueAt !== undefined) {
		const anchorDate = epochToLocalDate(payload.dueAt, timezone);
		return {
			anchorDate,
			timing: {
				timingKind: "due",
				allDay,
				timeOfDayMinutes: allDay
					? undefined
					: getLocalMinutesOfDay(payload.dueAt, timezone),
			},
		};
	}
	if (payload.startAt === null || payload.startAt === undefined) return null;
	const anchorDate = epochToLocalDate(payload.startAt, timezone);
	const timeOfDayMinutes = allDay
		? undefined
		: getLocalMinutesOfDay(payload.startAt, timezone);
	if (payload.endAt === null || payload.endAt === undefined) {
		return {
			anchorDate,
			timing: { timingKind: "start", allDay, timeOfDayMinutes },
		};
	}
	return {
		anchorDate,
		timing: {
			timingKind: "range",
			allDay,
			timeOfDayMinutes,
			durationDays: allDay
				? Math.max(
						0,
						diffLocalDays(anchorDate, epochToLocalDate(payload.endAt, timezone)),
					)
				: undefined,
			durationMinutes: allDay
				? undefined
				: Math.max(0, Math.round((payload.endAt - payload.startAt) / MINUTE_MS)),
		},
	};
};

// --- validation ---

const isInteger = (value: number) => Number.isInteger(value);

export const getRecurrenceRuleValidationError = (
	rule: RecurrenceRuleArg & { anchorDate?: string },
): string | null => {
	if (!RECURRENCE_FREQUENCIES.includes(rule.frequency)) {
		return "Choose how often this repeats";
	}
	if (
		!isInteger(rule.interval) ||
		rule.interval < 1 ||
		rule.interval > MAX_RECURRENCE_INTERVAL
	) {
		return `Repeat interval must be between 1 and ${MAX_RECURRENCE_INTERVAL}`;
	}
	if (rule.byWeekdays !== undefined) {
		if (rule.frequency !== "weekly") {
			return "Weekday choices only apply to weekly repeats";
		}
		if (
			rule.byWeekdays.length === 0 ||
			rule.byWeekdays.length > 7 ||
			rule.byWeekdays.some((day) => !isInteger(day) || day < 0 || day > 6) ||
			new Set(rule.byWeekdays).size !== rule.byWeekdays.length
		) {
			return "Pick valid weekdays";
		}
	}
	if (rule.anchorDate !== undefined && !parseLocalDate(rule.anchorDate)) {
		return "Repeat start date is invalid";
	}
	if (rule.untilDate !== undefined) {
		if (!parseLocalDate(rule.untilDate)) return "End date is invalid";
		if (rule.anchorDate !== undefined && rule.untilDate < rule.anchorDate) {
			return "End date must be on or after the first occurrence";
		}
	}
	if (rule.count !== undefined) {
		if (
			!isInteger(rule.count) ||
			rule.count < 1 ||
			rule.count > MAX_RECURRENCE_COUNT
		) {
			return `Number of times must be between 1 and ${MAX_RECURRENCE_COUNT}`;
		}
	}
	return null;
};

// --- labels ---

const formatWeekdayList = (weekdays: number[]) =>
	weekdays.map((day) => WEEKDAY_LABELS[day]).join(", ");

export const formatLocalDateLabel = (date: string): string => {
	const parts = parseLocalDate(date);
	if (!parts) return date;
	return `${MONTH_LABELS[parts.month - 1]} ${parts.day}, ${parts.year}`;
};

/**
 * Human label for a rule, e.g. "Every 2 weeks on Mon, Wed until Mar 5, 2027".
 * Works with or without an anchor date (client-side rules omit it); anchor-
 * derived details ("on day 15") are dropped when no anchor is available.
 */
export const describeRecurrence = (
	rule: RecurrenceRuleArg & { anchorDate?: string },
): string => {
	const anchor = rule.anchorDate ? parseLocalDate(rule.anchorDate) : null;
	let base: string;
	if (rule.frequency === "daily") {
		base = rule.interval === 1 ? "Daily" : `Every ${rule.interval} days`;
	} else if (rule.frequency === "weekly") {
		const weekdays = rule.byWeekdays?.length
			? [...new Set(rule.byWeekdays)].sort((a, b) => a - b)
			: rule.anchorDate
				? [getLocalWeekday(rule.anchorDate)]
				: [];
		const onDays = weekdays.length
			? ` on ${formatWeekdayList(weekdays)}`
			: "";
		base =
			rule.interval === 1
				? `Weekly${onDays}`
				: `Every ${rule.interval} weeks${onDays}`;
	} else if (rule.frequency === "monthly") {
		const day = anchor ? ` on day ${anchor.day}` : "";
		base =
			rule.interval === 1
				? `Monthly${day}`
				: `Every ${rule.interval} months${day}`;
	} else {
		const onDate = anchor
			? ` on ${MONTH_LABELS[anchor.month - 1]} ${anchor.day}`
			: "";
		base =
			rule.interval === 1
				? `Yearly${onDate}`
				: `Every ${rule.interval} years${onDate}`;
	}
	if (rule.untilDate) {
		return `${base} until ${formatLocalDateLabel(rule.untilDate)}`;
	}
	if (rule.count !== undefined) {
		return `${base}, ${rule.count} ${rule.count === 1 ? "time" : "times"}`;
	}
	return base;
};

// --- deterministic natural-language parsing ---

const WORD_NUMBERS: Record<string, number> = {
	one: 1,
	two: 2,
	three: 3,
	four: 4,
	five: 5,
	six: 6,
	seven: 7,
	eight: 8,
	nine: 9,
	ten: 10,
	eleven: 11,
	twelve: 12,
};

const WEEKDAY_NAME_PATTERN =
	"sundays?|sun|mondays?|mon|tuesdays?|tues?|wednesdays?|wed|thursdays?|thur?s?|fridays?|fri|saturdays?|sat";

const weekdayFromName = (name: string): number | null => {
	const prefix = name.slice(0, 3);
	const index = [
		"sun",
		"mon",
		"tue",
		"wed",
		"thu",
		"fri",
		"sat",
	].indexOf(prefix);
	return index === -1 ? null : index;
};

const parseNumberToken = (token: string | undefined): number | null => {
	if (!token) return null;
	const normalized = token.trim().toLowerCase();
	if (normalized in WORD_NUMBERS) return WORD_NUMBERS[normalized];
	const value = Number(normalized);
	return Number.isInteger(value) && value > 0 ? value : null;
};

const parseWeekdayList = (text: string): number[] | null => {
	const matches = text.match(new RegExp(WEEKDAY_NAME_PATTERN, "gi"));
	if (!matches || matches.length === 0) return null;
	const weekdays: number[] = [];
	for (const match of matches) {
		const weekday = weekdayFromName(match.toLowerCase());
		if (weekday === null) return null;
		if (!weekdays.includes(weekday)) weekdays.push(weekday);
	}
	return weekdays.sort((a, b) => a - b);
};

const NUMBER_TOKEN = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";

const TIME_VALUE =
	"(?:\\d{1,2}(?::\\d{2})? ?(?:am|pm|a\\.m\\.?|p\\.m\\.?)|\\d{1,2}:\\d{2}|noon|midnight)";
const TIME_SUFFIX_PATTERNS = [
	new RegExp(
		`,? (?:starting )?(?:at|@|from) (?:${TIME_VALUE}|\\d{1,2})(?: ?(?:-|–|to|until|till) ?(?:${TIME_VALUE}|\\d{1,2}))?$`,
	),
	new RegExp(
		`,? ${TIME_VALUE}(?: ?(?:-|–|to|until|till) ?(?:${TIME_VALUE}|\\d{1,2}))?$`,
	),
	/,? (?:in the )?(?:mornings?|afternoons?|evenings?|nights?)$/,
];

// LLM callers copy repetition phrases verbatim, so a time of day often rides
// along ("every thursday at 9pm"). Timing is derived from the item's own
// dates, never from this phrase — strip it instead of failing the parse.
const stripTimeOfDaySuffix = (phrase: string): string => {
	let result = phrase;
	let changed = true;
	while (changed) {
		changed = false;
		for (const pattern of TIME_SUFFIX_PATTERNS) {
			const next = result.replace(pattern, "").trim();
			if (next !== result) {
				result = next;
				changed = true;
			}
		}
	}
	return result;
};

/**
 * Deterministic parser for simple repetition phrases ("every tuesday",
 * "every 2 weeks", "monthly", "weekdays"). Returns null whenever the phrase
 * is not confidently understood — callers should flag those for review.
 * `anchorWeekday` (0=Sun..6=Sat) fills in weekly rules with no explicit days.
 */
export const parseRecurrenceText = (
	text: string,
	anchorWeekday: number,
): RecurrenceRuleArg | null => {
	let normalized = text.trim().toLowerCase().replace(/\s+/g, " ");
	if (!normalized) return null;

	// Unsupported constructs we can detect: "every 2nd Tuesday", "first Monday".
	if (/\b(first|second|third|fourth|fifth|last|\d+(st|nd|rd|th))\b/.test(normalized)) {
		return null;
	}

	normalized = stripTimeOfDaySuffix(normalized);
	if (!normalized) return null;

	if (/^(daily|every ?day|each day|once a day)$/.test(normalized)) {
		return { frequency: "daily", interval: 1 };
	}
	if (/^every other day$/.test(normalized)) {
		return { frequency: "daily", interval: 2 };
	}
	let match = new RegExp(`^every ${NUMBER_TOKEN} days?$`).exec(normalized);
	if (match) {
		const interval = parseNumberToken(match[1]);
		return interval ? { frequency: "daily", interval } : null;
	}

	if (/^(weekly|every week|once a week)$/.test(normalized)) {
		return { frequency: "weekly", interval: 1, byWeekdays: [anchorWeekday] };
	}
	if (/^(biweekly|every other week|fortnightly)$/.test(normalized)) {
		return { frequency: "weekly", interval: 2, byWeekdays: [anchorWeekday] };
	}
	match = new RegExp(`^every ${NUMBER_TOKEN} weeks?$`).exec(normalized);
	if (match) {
		const interval = parseNumberToken(match[1]);
		return interval
			? { frequency: "weekly", interval, byWeekdays: [anchorWeekday] }
			: null;
	}

	if (/^(every )?week ?days$|^every weekday$/.test(normalized)) {
		return { frequency: "weekly", interval: 1, byWeekdays: [1, 2, 3, 4, 5] };
	}

	// "every tuesday", "every tue and thu", "tuesdays", "on mondays",
	// "every other tuesday", "every 2 weeks on tuesday".
	const weekdayPhrase = new RegExp(
		`^(?:on )?(?:every )?(?:(other|${NUMBER_TOKEN.slice(1, -1)}) )?((?:(?:${WEEKDAY_NAME_PATTERN})(?:,? and | ?, ?| )?)+)$`,
	).exec(normalized);
	if (weekdayPhrase) {
		const weekdays = parseWeekdayList(weekdayPhrase[2]);
		if (weekdays) {
			const intervalToken = weekdayPhrase[1];
			const interval =
				intervalToken === undefined
					? 1
					: intervalToken === "other"
						? 2
						: (parseNumberToken(intervalToken) ?? 0);
			if (interval < 1) return null;
			return { frequency: "weekly", interval, byWeekdays: weekdays };
		}
	}
	match = new RegExp(
		`^every ${NUMBER_TOKEN} weeks? on ((?:(?:${WEEKDAY_NAME_PATTERN})(?:,? and | ?, ?| )?)+)$`,
	).exec(normalized);
	if (match) {
		const interval = parseNumberToken(match[1]);
		const weekdays = parseWeekdayList(match[2]);
		if (interval && weekdays) {
			return { frequency: "weekly", interval, byWeekdays: weekdays };
		}
		return null;
	}
	match = new RegExp(
		`^(?:weekly|every week) on ((?:(?:${WEEKDAY_NAME_PATTERN})(?:,? and | ?, ?| )?)+)$`,
	).exec(normalized);
	if (match) {
		const weekdays = parseWeekdayList(match[1]);
		return weekdays
			? { frequency: "weekly", interval: 1, byWeekdays: weekdays }
			: null;
	}

	if (/^(monthly|every month|once a month)$/.test(normalized)) {
		return { frequency: "monthly", interval: 1 };
	}
	if (/^every other month$/.test(normalized)) {
		return { frequency: "monthly", interval: 2 };
	}
	match = new RegExp(`^every ${NUMBER_TOKEN} months?$`).exec(normalized);
	if (match) {
		const interval = parseNumberToken(match[1]);
		return interval ? { frequency: "monthly", interval } : null;
	}

	if (/^(yearly|annually|every year|once a year)$/.test(normalized)) {
		return { frequency: "yearly", interval: 1 };
	}
	match = new RegExp(`^every ${NUMBER_TOKEN} years?$`).exec(normalized);
	if (match) {
		const interval = parseNumberToken(match[1]);
		return interval ? { frequency: "yearly", interval } : null;
	}

	return null;
};
