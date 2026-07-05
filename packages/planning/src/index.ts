import { PLANNING_ITEM_TYPE_OPTIONS } from "@solenne/items";

// Cross-platform "Ask" assistant helpers (proposal labels/diffs, NL draft shape,
// suggestion chips). Lives in a sibling module; re-exported here so both web and
// mobile import everything from `@solenne/planning`.
export * from "./assistant";

export const ITEM_TYPE_OPTIONS = PLANNING_ITEM_TYPE_OPTIONS;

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
		return {
			...form,
			timingMode,
			allDay: false,
			startAt: "",
			endAt: "",
			dueAt: "",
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

export type PlanningValidationField = "title" | "startAt" | "endAt" | "dueAt";

export type PlanningValidationError = {
	field: PlanningValidationField;
	message: string;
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
			: null;
	}

	const startAt = parseInputValue(form.startAt, form.allDay);
	if (startAt === null) {
		return { field: "startAt", message: "Start date is required." };
	}

	if (form.timingMode === "start") {
		return null;
	}

	const endAt = parseInputValue(form.endAt, form.allDay);
	if (endAt === null) {
		return { field: "endAt", message: "End date is required." };
	}

	if (form.allDay) {
		return endAt < startAt
			? {
					field: "endAt",
					message: "End date must be on or after the start date.",
				}
			: null;
	}

	return endAt <= startAt
		? { field: "endAt", message: "End time must be after the start time." }
		: null;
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
	a.dueAt === b.dueAt;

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
};

export const createFormState = <
	TUserId extends string,
	TKidId extends string = string,
>(
	record: PlanningRecordDraft<TUserId, TKidId>,
): PlanningFormState<TUserId, TKidId> => {
	const allDay = record.allDay ?? false;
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
	};
};
