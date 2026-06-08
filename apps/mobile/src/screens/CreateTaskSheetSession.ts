import type { Id } from "@convex/_generated/dataModel";
import {
	type CreateItemDraft,
	createFormState,
	draftToCreateItemDraft,
	EMPTY_FORM,
	formatInputValue,
	type ItemTypeValue,
	type PlanningFormState,
	parseInputValue,
	type QuickCreateDraft,
} from "@solenne/planning";
import type { FunctionReturnType } from "convex/server";
import { Dimensions } from "react-native";

import type { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";

export const ITEM_TYPES: Array<{
	value: ItemTypeValue;
	label: string;
	color: string;
}> = [
	{ value: "task", label: "Task", color: solenneColors.typeTask },
	{ value: "event", label: "Event", color: solenneColors.typeEvent },
	{ value: "deadline", label: "Deadline", color: solenneColors.typeDeadline },
	{ value: "payment", label: "Payment", color: solenneColors.typePayment },
	{ value: "form", label: "Form", color: solenneColors.typeForm },
	{ value: "pickup", label: "Pickup", color: solenneColors.typePickup },
	{ value: "bring", label: "Bring", color: solenneColors.typeBring },
	{ value: "other", label: "Other", color: solenneColors.stone },
];

export const TIMING_OPTIONS = [
	{ value: "none", label: "No date" },
	{ value: "start", label: "Starts" },
	{ value: "range", label: "Starts & ends" },
	{ value: "due", label: "Due" },
] as const;

export const SCREEN_HEIGHT = Dimensions.get("window").height;

const defaultDate = () => {
	const d = new Date();
	d.setHours(9, 0, 0, 0);
	return d;
};

const addMinutes = (date: Date, minutes: number) =>
	new Date(date.getTime() + minutes * 60 * 1000);

export const firstInitial = (name: string) =>
	name.trim().split(/\s+/)[0]?.[0]?.toUpperCase() ?? "?";

export type MobilePlanningFormState = PlanningFormState<Id<"users">>;
export type CreateTaskSheetSource = "inbox" | "calendar";
export type CreateTaskSheetMessageContext = {
	_id: Id<"messages">;
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	receivedAt: number;
	snippet?: string;
} | null;
export type CreateTaskSheetCandidate = {
	_id: Id<"extractionCandidates">;
	actionability: MobilePlanningFormState["actionability"];
	itemType: MobilePlanningFormState["itemType"];
	title: string;
	summary?: string;
	location?: string;
	confidenceScore?: number;
	evidenceText?: string;
	message?: CreateTaskSheetMessageContext;
	allDay?: boolean;
	startAt?: number;
	endAt?: number;
	dueAt?: number;
};
type CreateTaskSheetCreateRequest = {
	mode: "create";
	source: CreateTaskSheetSource;
	initialValues?: CreateItemDraft<Id<"users">>;
	requestId: number;
};

type CreateTaskSheetItemRequest = {
	mode: "item";
	source: CreateTaskSheetSource;
	itemId: Id<"items">;
	requestId: number;
};

type CreateTaskSheetCandidateRequest = {
	mode: "candidate";
	source: CreateTaskSheetSource;
	candidate: CreateTaskSheetCandidate;
	requestId: number;
};

// "Review item" for an assistant createItems draft: instead of writing to Convex
// on save, the editor hands the edited draft back via `onResolve` so the Ask
// proposal stays the server-validated source of truth (it's confirmed through
// confirmProposal with an editedPayload). Mirrors web's ProposalEditDrawer.
export type QuickCreateDraftValue = QuickCreateDraft<Id<"users">>;

// Narrowed result of `quickcreate.parse`, mirroring web's local ParseResult. The
// generated action returns a richer `capped` meter; we only read remainingUnits
// for the cap notice, so a structural cast at the call site is sufficient.
export type QuickCreateParseResult =
	| {
			status: "ok";
			drafts: QuickCreateDraftValue[];
			needsClarification: string | null;
	  }
	| { status: "capped"; meter: { remainingUnits: number | "unlimited" } }
	| { status: "error"; code: string };

type CreateTaskSheetDraftEditRequest = {
	mode: "draftEdit";
	source: CreateTaskSheetSource;
	draft: QuickCreateDraftValue;
	// Id into taskRouteResolvers; the /task screen calls the registered resolver on
	// save so the Ask proposal card receives the edited draft (no Convex write here).
	resolverId: string;
	requestId: number;
};

export type CreateTaskSheetRequest =
	| CreateTaskSheetCreateRequest
	| CreateTaskSheetItemRequest
	| CreateTaskSheetCandidateRequest
	| CreateTaskSheetDraftEditRequest;

type ItemDetail = FunctionReturnType<typeof api.items.getById>;
export type CreateTaskSheetItemDetail = NonNullable<ItemDetail>;

export const FLAG_CATEGORIES = [
	{ value: "wrong_date", label: "Wrong date/time" },
	{ value: "wrong_type", label: "Wrong type" },
	{ value: "doesnt_exist", label: "Doesn't exist" },
	{ value: "duplicate", label: "Duplicate" },
	{ value: "other", label: "Other" },
] as const;

export const createEmptyForm = (): MobilePlanningFormState => ({
	title: EMPTY_FORM.title,
	summary: EMPTY_FORM.summary,
	location: EMPTY_FORM.location,
	itemType: EMPTY_FORM.itemType,
	actionability: EMPTY_FORM.actionability,
	ownerUserId: "",
	timingMode: EMPTY_FORM.timingMode,
	allDay: EMPTY_FORM.allDay,
	startAt: EMPTY_FORM.startAt,
	endAt: EMPTY_FORM.endAt,
	dueAt: EMPTY_FORM.dueAt,
});

export const createFormFromDraft = (
	draft: CreateItemDraft<Id<"users">> | undefined,
): MobilePlanningFormState => {
	if (!draft) return createEmptyForm();
	return createFormState<Id<"users">>({
		title: draft.title ?? "",
		summary: draft.summary,
		location: draft.location,
		itemType: draft.itemType ?? "task",
		actionability: draft.actionability ?? "action",
		ownerUserId: draft.ownerUserId,
		allDay: draft.allDay,
		startAt: draft.startAt,
		endAt: draft.endAt,
		dueAt: draft.dueAt,
	});
};

// Seed the editor form from an assistant NL draft, reusing the same
// draft→record→form path the manual create flow uses so timing mode and all-day
// resolve identically.
export const createFormFromQuickCreateDraft = (
	draft: QuickCreateDraftValue,
): MobilePlanningFormState =>
	createFormFromDraft(draftToCreateItemDraft(draft));

export const createFormFromItem = (
	item: NonNullable<ItemDetail>,
): MobilePlanningFormState =>
	createFormState<Id<"users">>({
		title: item.title,
		summary: item.summary,
		location: item.location,
		itemType: item.type,
		actionability: item.actionability,
		ownerUserId: item.ownerUserId,
		allDay: item.allDay,
		startAt: item.startAt,
		endAt: item.endAt,
		dueAt: item.dueAt,
	});

export const createFormFromCandidate = (
	candidate: CreateTaskSheetCandidate,
): MobilePlanningFormState =>
	createFormState<Id<"users">>({
		title: candidate.title,
		summary: candidate.summary,
		location: candidate.location,
		itemType: candidate.itemType,
		actionability: candidate.actionability,
		allDay: candidate.allDay,
		startAt: candidate.startAt,
		endAt: candidate.endAt,
		dueAt: candidate.dueAt,
	});

export const valueToDate = (value: string, allDay: boolean) => {
	const timestamp = parseInputValue(value, allDay);
	return timestamp === null ? defaultDate() : new Date(timestamp);
};

export const ensurePickerDefaultValues = (
	form: MobilePlanningFormState,
	baseDate = defaultDate(),
): MobilePlanningFormState => {
	if (form.timingMode === "none") return form;

	const existingStart = parseInputValue(form.startAt, form.allDay);
	const defaultStartDate =
		existingStart === null ? baseDate : new Date(existingStart);
	const defaultStart = formatInputValue(
		defaultStartDate.getTime(),
		form.allDay,
	);
	const defaultEnd = formatInputValue(
		(form.allDay
			? defaultStartDate
			: addMinutes(defaultStartDate, 60)
		).getTime(),
		form.allDay,
	);

	if (form.timingMode === "due") {
		return form.dueAt ? form : { ...form, dueAt: defaultStart };
	}

	if (form.timingMode === "start") {
		return form.startAt ? form : { ...form, startAt: defaultStart };
	}

	const startAt = form.startAt || defaultStart;
	let endAt = form.endAt || defaultEnd;
	const parsedStartAt = parseInputValue(startAt, form.allDay);
	const parsedEndAt = parseInputValue(endAt, form.allDay);
	if (
		!form.allDay &&
		parsedStartAt !== null &&
		parsedEndAt !== null &&
		parsedEndAt <= parsedStartAt
	) {
		endAt = formatInputValue(
			addMinutes(new Date(parsedStartAt), 60).getTime(),
			false,
		);
	}

	return {
		...form,
		startAt,
		endAt,
	};
};

export const replaceDatePart = (
	currentValue: string,
	allDay: boolean,
	date: Date,
) => {
	const current = valueToDate(currentValue, allDay);
	current.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
	current.setSeconds(0, 0);
	return formatInputValue(current.getTime(), allDay);
};

export const replaceTimePart = (
	currentValue: string,
	allDay: boolean,
	time: Date,
) => {
	const current = valueToDate(currentValue, allDay);
	current.setHours(time.getHours(), time.getMinutes(), 0, 0);
	return formatInputValue(current.getTime(), allDay);
};
