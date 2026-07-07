import type { Id } from "@convex/_generated/dataModel";
import {
	buildEditablePlanningPayload as buildSharedEditablePlanningPayload,
	createFormState as createSharedFormState,
	type ItemStatus,
	type ItemTypeValue,
	type PlanningTimingMode,
	type PlanningValidationError,
	type PlanningValidationField,
	type RecurrenceRuleArg,
	EMPTY_FORM as SHARED_EMPTY_FORM,
	type CreateItemDraft as SharedCreateItemDraft,
	type EditablePlanningPayload as SharedEditablePlanningPayload,
	type PlanningFormState as SharedPlanningFormState,
} from "@solenne/planning";

export {
	ACTIONABILITY_OPTIONS,
	describeRecurrence,
	formatInputValue,
	formStatesMatch,
	getPlanningFormValidationError,
	getPlanningTimingMode,
	ITEM_TYPE_OPTIONS,
	parseInputValue,
	setPlanningTimingMode,
} from "@solenne/planning";
export type { RecurrenceRuleArg };

// Rule shape returned by api.item_series.getForItem (nulls instead of
// undefined for the optional pieces, per Convex validator conventions).
export type ItemSeriesInfo = {
	seriesId: Id<"itemSeries">;
	status: "active" | "ended" | "deleted";
	frequency: "daily" | "weekly" | "monthly" | "yearly";
	interval: number;
	byWeekdays: number[] | null;
	anchorDate: string;
	untilDate: string | null;
	count: number | null;
	timezone: string;
	occurrenceDate: string | null;
	label: string;
};

export const seriesInfoToRecurrenceRule = (
	info: ItemSeriesInfo,
): RecurrenceRuleArg => ({
	frequency: info.frequency,
	interval: info.interval,
	...(info.byWeekdays ? { byWeekdays: info.byWeekdays } : {}),
	...(info.untilDate !== null ? { untilDate: info.untilDate } : {}),
	...(info.count !== null ? { count: info.count } : {}),
});

export type { ItemStatus, ItemTypeValue, PlanningTimingMode };
export type CreateItemDraft = SharedCreateItemDraft<Id<"users">, Id<"kids">>;
export type PlanningFormState = SharedPlanningFormState<
	Id<"users">,
	Id<"kids">
>;
export type EditablePlanningPayload = SharedEditablePlanningPayload<
	Id<"users">,
	Id<"kids">
>;
export type { PlanningValidationError, PlanningValidationField };

export const EMPTY_FORM: PlanningFormState = {
	...SHARED_EMPTY_FORM,
	ownerUserId: "",
	kidId: "",
};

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
	evidenceSource?: "body" | "attachment";
	attachmentFilename?: string;
	kidId?: Id<"kids">;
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

export type DrawerMode = "candidate" | "item" | "create";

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
	kidId?: Id<"kids">;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	// Series rule prefill for item mode (from api.item_series.getForItem).
	recurrence?: RecurrenceRuleArg | null;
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
	kidId?: Id<"kids">;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	message: MessageContext;
	status?: ItemStatus;
	completedAt?: number;
	// Set on recurring-series occurrence docs; lets the drawer know an item is
	// in a series before the (separate) item_series.getForItem query resolves.
	seriesId?: Id<"itemSeries">;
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
	kidId: candidate.kidId,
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
		kidId: item.kidId,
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
	kidId: draft?.kidId,
	dueAt: draft?.dueAt,
	startAt: draft?.startAt,
	endAt: draft?.endAt,
	allDay: draft?.allDay,
	recurrence: draft?.recurrence,
	message: null,
});

export const createFormState = (record: DrawerRecord): PlanningFormState =>
	createSharedFormState<Id<"users">, Id<"kids">>(record);

export const focusPlanningValidationField = (
	field: PlanningValidationField,
) => {
	if (typeof document === "undefined") return;
	const element = document.getElementById(`planning-item-${field}`);
	if (!element) return;
	element.scrollIntoView({ behavior: "smooth", block: "center" });
	if (element instanceof HTMLElement) element.focus();
};

export const buildEditablePlanningPayload = (
	form: PlanningFormState,
): EditablePlanningPayload => buildSharedEditablePlanningPayload(form);
