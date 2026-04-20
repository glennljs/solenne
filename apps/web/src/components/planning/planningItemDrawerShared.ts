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
	ownerUserId?: Id<"users">;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	message: MessageContext;
};

export type PlanningFormState = {
	title: string;
	summary: string;
	location: string;
	itemType: ItemTypeValue;
	actionability: "action" | "fyi";
	ownerUserId: Id<"users"> | "";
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
	allDay: false,
	startAt: "",
	endAt: "",
	dueAt: "",
};

export interface PlanningItemDrawerProps {
	mode: DrawerMode;
	open: boolean;
	onOpenChange: (open: boolean) => void;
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
		ownerUserId: item.ownerUserId,
		dueAt: item.dueAt,
		startAt: item.startAt,
		endAt: item.endAt,
		allDay: item.allDay,
		message: item.message,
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
		allDay,
		startAt: formatInputValue(record.startAt, allDay),
		endAt: formatInputValue(record.endAt, allDay),
		dueAt: formatInputValue(record.dueAt, allDay),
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
	a.allDay === b.allDay &&
	a.startAt === b.startAt &&
	a.endAt === b.endAt &&
	a.dueAt === b.dueAt;
