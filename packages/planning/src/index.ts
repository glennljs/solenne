import { PLANNING_ITEM_TYPE_OPTIONS } from "@solenne/items";
import {
	getRecurrenceRuleValidationError,
	MAX_RECURRENCE_COUNT,
	MAX_RECURRENCE_INTERVAL,
	type RecurrenceFrequency,
	type RecurrenceRuleArg,
} from "@solenne/recurrence";

// Cross-platform "Ask" assistant helpers (proposal labels/diffs, NL draft shape,
// suggestion chips). Lives in a sibling module; re-exported here so both web and
// mobile import everything from `@solenne/planning`.
export * from "./assistant";

// Recurrence primitives both apps need alongside the form helpers.
export {
	describeRecurrence,
	MAX_RECURRENCE_COUNT,
	MAX_RECURRENCE_INTERVAL,
	type RecurrenceFrequency,
	type RecurrenceRuleArg,
} from "@solenne/recurrence";

export const ITEM_TYPE_OPTIONS = PLANNING_ITEM_TYPE_OPTIONS;

export type PlanningRecurrenceEndMode = "never" | "onDate" | "afterCount";

export const RECURRENCE_FREQUENCY_OPTIONS = [
	{ value: "", label: "Never" },
	{ value: "daily", label: "Daily" },
	{ value: "weekly", label: "Weekly" },
	{ value: "monthly", label: "Monthly" },
	{ value: "yearly", label: "Yearly" },
] as const;

// Monday-first to match the calendar grid; values are 0=Sun..6=Sat.
export const RECURRENCE_WEEKDAY_OPTIONS = [
	{ value: 1, label: "Mon" },
	{ value: 2, label: "Tue" },
	{ value: 3, label: "Wed" },
	{ value: 4, label: "Thu" },
	{ value: 5, label: "Fri" },
	{ value: 6, label: "Sat" },
	{ value: 0, label: "Sun" },
] as const;

export const RECURRENCE_END_MODE_OPTIONS = [
	{ value: "never", label: "Never" },
	{ value: "onDate", label: "On date" },
	{ value: "afterCount", label: "After" },
] as const;

export const ACTIONABILITY_OPTIONS = [
	{ value: "action", label: "Action" },
	{ value: "fyi", label: "FYI" },
] as const;

export type PlanningTimingMode = "none" | "start" | "range" | "due";
export type ItemTypeValue = (typeof ITEM_TYPE_OPTIONS)[number]["value"];
export type ItemStatus = "new" | "active" | "done" | "dismissed";

export type CreateItemDraft<
	TUserId extends string = string,
	TKidId extends string = string,
> = {
	title?: string;
	summary?: string;
	location?: string;
	itemType?: ItemTypeValue;
	actionability?: "action" | "fyi";
	ownerUserId?: TUserId;
	kidId?: TKidId;
	allDay?: boolean;
	startAt?: number;
	endAt?: number;
	dueAt?: number;
	recurrence?: RecurrenceRuleArg;
};

export type PlanningFormState<
	TUserId extends string = string,
	TKidId extends string = string,
> = {
	title: string;
	summary: string;
	location: string;
	itemType: ItemTypeValue;
	actionability: "action" | "fyi";
	ownerUserId: TUserId | "";
	kidId: TKidId | "";
	timingMode: PlanningTimingMode;
	allDay: boolean;
	startAt: string;
	endAt: string;
	dueAt: string;
	// Recurrence ("" frequency = does not repeat). Interval/count are raw text
	// input values; until is a local "YYYY-MM-DD".
	recurrenceFrequency: "" | RecurrenceFrequency;
	recurrenceInterval: string;
	recurrenceWeekdays: number[];
	recurrenceEndMode: PlanningRecurrenceEndMode;
	recurrenceUntil: string;
	recurrenceCount: string;
};

export const EMPTY_FORM: PlanningFormState = {
	title: "",
	summary: "",
	location: "",
	itemType: "task",
	actionability: "action",
	ownerUserId: "",
	kidId: "",
	timingMode: "none",
	allDay: false,
	startAt: "",
	endAt: "",
	dueAt: "",
	recurrenceFrequency: "",
	recurrenceInterval: "",
	recurrenceWeekdays: [],
	recurrenceEndMode: "never",
	recurrenceUntil: "",
	recurrenceCount: "",
};

export const formatInputValue = (
	timestamp: number | undefined,
	allDay: boolean,
): string => {
	if (timestamp === undefined) return "";
	const date = new Date(timestamp);
	const pad = (value: number) => String(value).padStart(2, "0");
	const yyyy = date.getFullYear();
	const mm = pad(date.getMonth() + 1);
	const dd = pad(date.getDate());
	if (allDay) return `${yyyy}-${mm}-${dd}`;
	const hh = pad(date.getHours());
	const min = pad(date.getMinutes());
	return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
};

export const parseInputValue = (
	value: string,
	allDay: boolean,
): number | null => {
	if (!value) return null;
	if (allDay) {
		const [year, month, day] = value.split("-").map(Number);
		if (!year || !month || !day) return null;
		return new Date(year, month - 1, day).getTime();
	}
	const timestamp = new Date(value).getTime();
	return Number.isNaN(timestamp) ? null : timestamp;
};

export const getPlanningTimingMode = (value: {
	startAt?: number | null;
	endAt?: number | null;
	dueAt?: number | null;
}): PlanningTimingMode => {
	if (value.startAt !== undefined && value.startAt !== null) {
		return value.endAt !== undefined && value.endAt !== null
			? "range"
			: "start";
	}
	if (value.dueAt !== undefined && value.dueAt !== null) {
		return "due";
	}
	return "none";
};

export const setPlanningTimingMode = <
	TUserId extends string,
	TKidId extends string = string,
>(
	form: PlanningFormState<TUserId, TKidId>,
	timingMode: PlanningTimingMode,
): PlanningFormState<TUserId, TKidId> => {
	if (timingMode === form.timingMode) return form;

	if (timingMode === "none") {
		// Recurrence needs a date, so it clears along with the timing.
		return {
			...form,
			timingMode,
			allDay: false,
			startAt: "",
			endAt: "",
			dueAt: "",
			recurrenceFrequency: "",
			recurrenceInterval: "",
			recurrenceWeekdays: [],
			recurrenceEndMode: "never",
			recurrenceUntil: "",
			recurrenceCount: "",
		};
	}

	if (timingMode === "due") {
		const dueAt = form.dueAt || form.startAt || form.endAt;
		return {
			...form,
			timingMode,
			startAt: "",
			endAt: "",
			dueAt,
		};
	}

	if (timingMode === "start") {
		const startAt = form.startAt || form.dueAt || form.endAt;
		return {
			...form,
			timingMode,
			startAt,
			endAt: "",
			dueAt: "",
		};
	}

	const startAt = form.startAt || form.dueAt || form.endAt;
	return {
		...form,
		timingMode,
		startAt,
		endAt: form.endAt || startAt,
		dueAt: "",
	};
};

export type PlanningValidationField =
	| "title"
	| "startAt"
	| "endAt"
	| "dueAt"
	| "recurrenceInterval"
	| "recurrenceUntil"
	| "recurrenceCount";

export type PlanningValidationError = {
	field: PlanningValidationField;
	message: string;
};

// The local "YYYY-MM-DD" of the form's primary date input (the recurrence
// anchor), or "" when no date is set yet.
const getFormAnchorDate = <TUserId extends string, TKidId extends string>(
	form: PlanningFormState<TUserId, TKidId>,
): string => {
	const value = form.timingMode === "due" ? form.dueAt : form.startAt;
	return value.slice(0, 10);
};

const LOCAL_DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The recurrence rule described by the form, or null when the item does not
 * repeat. Assumes the form has already passed validation.
 */
export const getFormRecurrenceRule = <
	TUserId extends string,
	TKidId extends string = string,
>(
	form: PlanningFormState<TUserId, TKidId>,
): RecurrenceRuleArg | null => {
	if (!form.recurrenceFrequency || form.timingMode === "none") return null;
	const interval = Number.parseInt(form.recurrenceInterval || "1", 10);
	return {
		frequency: form.recurrenceFrequency,
		interval,
		...(form.recurrenceFrequency === "weekly" &&
		form.recurrenceWeekdays.length > 0
			? {
					byWeekdays: [...new Set(form.recurrenceWeekdays)].sort(
						(a, b) => a - b,
					),
				}
			: {}),
		...(form.recurrenceEndMode === "onDate" && form.recurrenceUntil
			? { untilDate: form.recurrenceUntil }
			: {}),
		...(form.recurrenceEndMode === "afterCount" && form.recurrenceCount
			? { count: Number.parseInt(form.recurrenceCount, 10) }
			: {}),
	};
};

const getRecurrenceFormValidationError = <
	TUserId extends string,
	TKidId extends string = string,
>(
	form: PlanningFormState<TUserId, TKidId>,
): PlanningValidationError | null => {
	if (!form.recurrenceFrequency) return null;

	const interval = Number.parseInt(form.recurrenceInterval || "1", 10);
	if (
		!Number.isInteger(interval) ||
		interval < 1 ||
		interval > MAX_RECURRENCE_INTERVAL
	) {
		return {
			field: "recurrenceInterval",
			message: `Repeat interval must be between 1 and ${MAX_RECURRENCE_INTERVAL}.`,
		};
	}

	if (form.recurrenceEndMode === "onDate") {
		if (!LOCAL_DATE_INPUT_PATTERN.test(form.recurrenceUntil)) {
			return {
				field: "recurrenceUntil",
				message: "Repeat end date is required.",
			};
		}
		const anchorDate = getFormAnchorDate(form);
		if (anchorDate && form.recurrenceUntil < anchorDate) {
			return {
				field: "recurrenceUntil",
				message: "Repeat end date must be on or after the first occurrence.",
			};
		}
	}

	if (form.recurrenceEndMode === "afterCount") {
		const count = Number.parseInt(form.recurrenceCount, 10);
		if (
			!Number.isInteger(count) ||
			count < 1 ||
			count > MAX_RECURRENCE_COUNT
		) {
			return {
				field: "recurrenceCount",
				message: `Number of repeats must be between 1 and ${MAX_RECURRENCE_COUNT}.`,
			};
		}
	}

	const rule = getFormRecurrenceRule(form);
	if (rule) {
		const engineError = getRecurrenceRuleValidationError(rule);
		if (engineError) {
			return { field: "recurrenceInterval", message: `${engineError}.` };
		}
	}

	return null;
};

export const getPlanningFormValidationError = <
	TUserId extends string,
	TKidId extends string = string,
>(
	form: PlanningFormState<TUserId, TKidId>,
): PlanningValidationError | null => {
	if (!form.title.trim()) {
		return { field: "title", message: "Title is required." };
	}

	if (form.timingMode === "none") {
		return null;
	}

	if (form.timingMode === "due") {
		return parseInputValue(form.dueAt, form.allDay) === null
			? { field: "dueAt", message: "Due date is required." }
			: getRecurrenceFormValidationError(form);
	}

	const startAt = parseInputValue(form.startAt, form.allDay);
	if (startAt === null) {
		return { field: "startAt", message: "Start date is required." };
	}

	if (form.timingMode === "start") {
		return getRecurrenceFormValidationError(form);
	}

	const endAt = parseInputValue(form.endAt, form.allDay);
	if (endAt === null) {
		return { field: "endAt", message: "End date is required." };
	}

	if (form.allDay) {
		if (endAt < startAt) {
			return {
				field: "endAt",
				message: "End date must be on or after the start date.",
			};
		}
		return getRecurrenceFormValidationError(form);
	}

	if (endAt <= startAt) {
		return { field: "endAt", message: "End time must be after the start time." };
	}
	return getRecurrenceFormValidationError(form);
};

export type EditablePlanningPayload<
	TUserId extends string = string,
	TKidId extends string = string,
> = {
	title: string;
	summary: string | null;
	location: string | null;
	itemType: ItemTypeValue;
	type: ItemTypeValue;
	actionability: "action" | "fyi";
	ownerUserId: TUserId | null;
	kidId: TKidId | null;
	allDay: boolean | null;
	startAt: number | null;
	endAt: number | null;
	dueAt: number | null;
	recurrence: RecurrenceRuleArg | null;
};

export const buildEditablePlanningPayload = <
	TUserId extends string,
	TKidId extends string = string,
>(
	form: PlanningFormState<TUserId, TKidId>,
): EditablePlanningPayload<TUserId, TKidId> => {
	const validationError = getPlanningFormValidationError(form);
	if (validationError) {
		throw new Error(validationError.message);
	}

	const title = form.title.trim();
	const summary = form.summary.trim();
	const location = form.location.trim();
	const allDay = form.timingMode === "none" ? null : form.allDay ? true : null;
	const recurrence = getFormRecurrenceRule(form);

	if (form.timingMode === "none") {
		return {
			title,
			summary: summary || null,
			location: location || null,
			itemType: form.itemType,
			type: form.itemType,
			actionability: form.actionability,
			ownerUserId: form.ownerUserId || null,
			kidId: form.kidId || null,
			allDay,
			startAt: null,
			endAt: null,
			dueAt: null,
			recurrence,
		};
	}

	if (form.timingMode === "due") {
		return {
			title,
			summary: summary || null,
			location: location || null,
			itemType: form.itemType,
			type: form.itemType,
			actionability: form.actionability,
			ownerUserId: form.ownerUserId || null,
			kidId: form.kidId || null,
			allDay,
			startAt: null,
			endAt: null,
			dueAt: parseInputValue(form.dueAt, form.allDay),
			recurrence,
		};
	}

	if (form.timingMode === "start") {
		return {
			title,
			summary: summary || null,
			location: location || null,
			itemType: form.itemType,
			type: form.itemType,
			actionability: form.actionability,
			ownerUserId: form.ownerUserId || null,
			kidId: form.kidId || null,
			allDay,
			startAt: parseInputValue(form.startAt, form.allDay),
			endAt: null,
			dueAt: null,
			recurrence,
		};
	}

	return {
		title,
		summary: summary || null,
		location: location || null,
		itemType: form.itemType,
		type: form.itemType,
		actionability: form.actionability,
		ownerUserId: form.ownerUserId || null,
		kidId: form.kidId || null,
		allDay,
		startAt: parseInputValue(form.startAt, form.allDay),
		endAt: parseInputValue(form.endAt, form.allDay),
		dueAt: null,
		recurrence,
	};
};

export const formStatesMatch = <
	TUserId extends string,
	TKidId extends string = string,
>(
	a: PlanningFormState<TUserId, TKidId>,
	b: PlanningFormState<TUserId, TKidId>,
): boolean =>
	a.title === b.title &&
	a.summary === b.summary &&
	a.location === b.location &&
	a.itemType === b.itemType &&
	a.actionability === b.actionability &&
	a.ownerUserId === b.ownerUserId &&
	a.kidId === b.kidId &&
	a.timingMode === b.timingMode &&
	a.allDay === b.allDay &&
	a.startAt === b.startAt &&
	a.endAt === b.endAt &&
	a.dueAt === b.dueAt &&
	a.recurrenceFrequency === b.recurrenceFrequency &&
	a.recurrenceInterval === b.recurrenceInterval &&
	a.recurrenceWeekdays.join(",") === b.recurrenceWeekdays.join(",") &&
	a.recurrenceEndMode === b.recurrenceEndMode &&
	a.recurrenceUntil === b.recurrenceUntil &&
	a.recurrenceCount === b.recurrenceCount;

export type PlanningRecordDraft<
	TUserId extends string = string,
	TKidId extends string = string,
> = {
	title: string;
	summary?: string;
	location?: string;
	itemType: ItemTypeValue;
	actionability: "action" | "fyi";
	ownerUserId?: TUserId;
	kidId?: TKidId;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	// Optional so records that predate recurring series stay valid. Null and
	// undefined both mean "does not repeat".
	recurrence?: RecurrenceRuleArg | null;
};

export const createFormState = <
	TUserId extends string,
	TKidId extends string = string,
>(
	record: PlanningRecordDraft<TUserId, TKidId>,
): PlanningFormState<TUserId, TKidId> => {
	const allDay = record.allDay ?? false;
	const recurrence = record.recurrence ?? null;
	return {
		title: record.title,
		summary: record.summary ?? "",
		location: record.location ?? "",
		itemType: record.itemType,
		actionability: record.actionability,
		ownerUserId: record.ownerUserId ?? "",
		kidId: record.kidId ?? "",
		timingMode: getPlanningTimingMode(record),
		allDay,
		startAt: formatInputValue(record.startAt, allDay),
		endAt: formatInputValue(record.endAt, allDay),
		dueAt: formatInputValue(record.dueAt, allDay),
		recurrenceFrequency: recurrence?.frequency ?? "",
		recurrenceInterval:
			recurrence && recurrence.interval !== 1 ? String(recurrence.interval) : "",
		recurrenceWeekdays: recurrence?.byWeekdays ? [...recurrence.byWeekdays] : [],
		recurrenceEndMode: recurrence?.untilDate
			? "onDate"
			: recurrence?.count !== undefined && recurrence?.count !== null
				? "afterCount"
				: "never",
		recurrenceUntil: recurrence?.untilDate ?? "",
		recurrenceCount:
			recurrence?.count !== undefined && recurrence?.count !== null
				? String(recurrence.count)
				: "",
	};
};
