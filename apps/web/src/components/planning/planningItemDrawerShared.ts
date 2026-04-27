import type { Id } from "@convex/_generated/dataModel";

export interface CandidateReviewItemData {
	_id: Id<"extractionCandidates">;
	updatedAt: number;
	actionability: "action" | "fyi";
	itemType: string;
	title: string;
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	confidenceScore?: number;
	requiresReview: boolean;
	evidenceText?: string;
	message: {
		_id: Id<"messages">;
		subject?: string;
		fromName?: string;
		fromAddress?: string;
		receivedAt: number;
		snippet?: string;
	} | null;
}

export const FLAG_CATEGORIES = [
	{ value: "wrong_date", label: "Wrong date/time" },
	{ value: "wrong_type", label: "Wrong type" },
	{ value: "doesnt_exist", label: "Doesn't exist" },
	{ value: "duplicate", label: "Duplicate" },
	{ value: "other", label: "Other" },
] as const;

export const ITEM_TYPE_OPTIONS = [
	{ value: "task", label: "Task" },
	{ value: "event", label: "Event" },
	{ value: "deadline", label: "Deadline" },
	{ value: "payment", label: "Payment" },
	{ value: "form", label: "Form" },
	{ value: "pickup", label: "Pickup" },
	{ value: "bring", label: "Bring" },
	{ value: "other", label: "Other" },
] as const;

export const ACTIONABILITY_OPTIONS = [
	{ value: "action", label: "Action" },
	{ value: "fyi", label: "FYI" },
] as const;

export type DrawerMode = "candidate" | "item" | "create";
export type ItemTypeValue = (typeof ITEM_TYPE_OPTIONS)[number]["value"];
export type PlanningTimingMode = "none" | "start" | "range" | "due";
export type ItemStatus = "new" | "active" | "waiting" | "done" | "dismissed";

export type CreateItemDraft = {
	title?: string;
	summary?: string;
	location?: string;
	itemType?: ItemTypeValue;
	actionability?: "action" | "fyi";
	ownerUserId?: Id<"users">;
	allDay?: boolean;
	startAt?: number;
	endAt?: number;
	dueAt?: number;
};

export type MessageContext = {
	_id: Id<"messages">;
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	receivedAt: number;
	snippet?: string;
} | null;

export type DrawerRecord = {
	id: string;
	mode: DrawerMode;
	updatedAt: number;
	actionability: "action" | "fyi";
	itemType: ItemTypeValue;
	title: string;
	summary?: string;
	location?: string;
	ownerUserId?: Id<"users">;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	message: MessageContext;
	confidenceScore?: number;
	requiresReview?: boolean;
	evidenceText?: string;
	status?: ItemStatus;
	completedAt?: number;
};

export type ItemDrawerData = {
	_id: Id<"items">;
	householdId: Id<"households">;
	updatedAt: number;
	actionability: "action" | "fyi";
	type: ItemTypeValue;
	title: string;
	summary?: string;
	location?: string;
	evidenceText?: string;
	ownerUserId?: Id<"users">;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	message: MessageContext;
	status?: ItemStatus;
	completedAt?: number;
};

export type PlanningFormState = {
	title: string;
	summary: string;
	location: string;
	itemType: ItemTypeValue;
	actionability: "action" | "fyi";
	ownerUserId: Id<"users"> | "";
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
	timingMode: "none",
	allDay: false,
	startAt: "",
	endAt: "",
	dueAt: "",
};

export interface PlanningItemDrawerProps {
	mode: DrawerMode;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onViewFullEmail?: () => void;
	source?: "calendar" | "inbox";
	candidate?: CandidateReviewItemData | null;
	itemId?: Id<"items"> | null;
	householdId?: Id<"households">;
	initialValues?: CreateItemDraft;
}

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

export const createRecordFromCandidate = (
	candidate: CandidateReviewItemData,
): DrawerRecord => ({
	id: candidate._id,
	mode: "candidate",
	updatedAt: candidate.updatedAt,
	actionability: candidate.actionability,
	itemType: candidate.itemType as ItemTypeValue,
	title: candidate.title,
	summary: candidate.summary,
	location: candidate.location,
	dueAt: candidate.dueAt,
	startAt: candidate.startAt,
	endAt: candidate.endAt,
	allDay: candidate.allDay,
	message: candidate.message,
	confidenceScore: candidate.confidenceScore,
	requiresReview: candidate.requiresReview,
	evidenceText: candidate.evidenceText,
});

export const createRecordFromItem = (
	item: ItemDrawerData | null | undefined,
): DrawerRecord | null => {
	if (!item) return null;
	return {
		id: item._id,
		mode: "item",
		updatedAt: item.updatedAt,
		actionability: item.actionability,
		itemType: item.type,
		title: item.title,
		summary: item.summary,
		location: item.location,
		evidenceText: item.evidenceText,
		ownerUserId: item.ownerUserId,
		dueAt: item.dueAt,
		startAt: item.startAt,
		endAt: item.endAt,
		allDay: item.allDay,
		message: item.message,
		status: item.status,
		completedAt: item.completedAt,
	};
};

export const createRecordFromDraft = (
	draft: CreateItemDraft | undefined,
): DrawerRecord => ({
	id: "create",
	mode: "create",
	updatedAt: 0,
	actionability: draft?.actionability ?? "action",
	itemType: draft?.itemType ?? "task",
	title: draft?.title ?? "",
	summary: draft?.summary,
	location: draft?.location,
	ownerUserId: draft?.ownerUserId,
	dueAt: draft?.dueAt,
	startAt: draft?.startAt,
	endAt: draft?.endAt,
	allDay: draft?.allDay,
	message: null,
});

export const createFormState = (record: DrawerRecord): PlanningFormState => {
	const allDay = record.allDay ?? false;
	return {
		title: record.title,
		summary: record.summary ?? "",
		location: record.location ?? "",
		itemType: record.itemType,
		actionability: record.actionability,
		ownerUserId: record.ownerUserId ?? "",
		timingMode: getPlanningTimingMode(record),
		allDay,
		startAt: formatInputValue(record.startAt, allDay),
		endAt: formatInputValue(record.endAt, allDay),
		dueAt: formatInputValue(record.dueAt, allDay),
	};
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

export const setPlanningTimingMode = (
	form: PlanningFormState,
	timingMode: PlanningTimingMode,
): PlanningFormState => {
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

export const getPlanningFormValidationError = (
	form: PlanningFormState,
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

export const focusPlanningValidationField = (
	field: PlanningValidationField,
) => {
	if (typeof document === "undefined") return;
	const element = document.getElementById(`planning-item-${field}`);
	if (!element) return;
	element.scrollIntoView({ behavior: "smooth", block: "center" });
	if (element instanceof HTMLElement) element.focus();
};

export type EditablePlanningPayload = {
	title: string;
	summary: string | null;
	location: string | null;
	itemType: ItemTypeValue;
	type: ItemTypeValue;
	actionability: "action" | "fyi";
	ownerUserId: Id<"users"> | null;
	allDay: boolean | null;
	startAt: number | null;
	endAt: number | null;
	dueAt: number | null;
};

export const buildEditablePlanningPayload = (
	form: PlanningFormState,
): EditablePlanningPayload => {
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
		allDay,
		startAt: parseInputValue(form.startAt, form.allDay),
		endAt: parseInputValue(form.endAt, form.allDay),
		dueAt: null,
	};
};

export const formStatesMatch = (
	a: PlanningFormState,
	b: PlanningFormState,
): boolean =>
	a.title === b.title &&
	a.summary === b.summary &&
	a.location === b.location &&
	a.itemType === b.itemType &&
	a.actionability === b.actionability &&
	a.ownerUserId === b.ownerUserId &&
	a.timingMode === b.timingMode &&
	a.allDay === b.allDay &&
	a.startAt === b.startAt &&
	a.endAt === b.endAt &&
	a.dueAt === b.dueAt;
