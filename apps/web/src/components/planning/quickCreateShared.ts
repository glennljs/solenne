import type { Id } from "@convex/_generated/dataModel";
import { formatItemDateLabel } from "@/lib/itemDates";
import {
	type CreateItemDraft,
	createFormState,
	createRecordFromDraft,
	type EditablePlanningPayload,
	type ItemTypeValue,
	type PlanningFormState,
} from "./planningItemDrawerShared";

// Shape of a single draft returned by `quickcreate.parse` (the `draftItemValidator`
// in convex/quickcreate.ts). Declared explicitly rather than derived from the
// generated API type so this module stays import-light and usable from tests.
export type QuickCreateDraft = {
	actionability: "action" | "fyi";
	type: ItemTypeValue;
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
	confidenceScore: number | null;
	requiresReview: boolean;
	ambiguousTimingText: string | null;
	evidenceText: string | null;
};

// Arguments accepted by `items.createFromAssistant` (editable item fields plus
// the Quick-Create provenance/flag fields). `householdId` is supplied by the
// caller at mutation time.
export type CreateFromAssistantArgs = {
	actionability: "action" | "fyi";
	type: ItemTypeValue;
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
	confidenceScore?: number | null;
	requiresReview?: boolean;
	ambiguousTimingText?: string | null;
	evidenceText?: string | null;
};

const draftToCreateItemDraft = (draft: QuickCreateDraft): CreateItemDraft => ({
	title: draft.title,
	summary: draft.summary ?? undefined,
	location: draft.location ?? undefined,
	ownerUserId: draft.ownerUserId ?? undefined,
	itemType: draft.type,
	actionability: draft.actionability,
	allDay: draft.allDay ?? undefined,
	startAt: draft.startAt ?? undefined,
	endAt: draft.endAt ?? undefined,
	dueAt: draft.dueAt ?? undefined,
});

// Convert a parsed draft into the create-drawer form state, reusing the same
// record→form path the manual/candidate flows use so timing mode and all-day are
// resolved identically.
export const draftToFormState = (draft: QuickCreateDraft): PlanningFormState =>
	createFormState(createRecordFromDraft(draftToCreateItemDraft(draft)));

export const draftToEditablePlanningPayload = (
	draft: QuickCreateDraft,
): EditablePlanningPayload => ({
	actionability: draft.actionability,
	itemType: draft.type,
	type: draft.type,
	title: draft.title,
	summary: draft.summary,
	location: draft.location,
	ownerUserId: draft.ownerUserId ?? null,
	dueAt: draft.dueAt,
	startAt: draft.startAt,
	endAt: draft.endAt,
	allDay: draft.allDay,
});

export const buildEditedQuickCreateDraft = (
	payload: EditablePlanningPayload,
	originalDraft: QuickCreateDraft,
): QuickCreateDraft => ({
	actionability: payload.actionability,
	type: payload.type,
	title: payload.title,
	summary: payload.summary,
	location: payload.location,
	ownerUserId: payload.ownerUserId,
	dueAt: payload.dueAt,
	startAt: payload.startAt,
	endAt: payload.endAt,
	allDay: payload.allDay,
	confidenceScore: originalDraft.confidenceScore,
	requiresReview: originalDraft.requiresReview,
	ambiguousTimingText: originalDraft.ambiguousTimingText,
	evidenceText: originalDraft.evidenceText,
});

// Build the `createFromAssistant` payload from the (possibly edited) form plus the
// draft's provenance fields, so edits are honored while flags are still recorded.
export const buildCreateFromAssistantArgs = (
	payload: {
		actionability: "action" | "fyi";
		type: ItemTypeValue;
		title: string;
		summary: string | null;
		location: string | null;
		ownerUserId: Id<"users"> | null;
		dueAt: number | null;
		startAt: number | null;
		endAt: number | null;
		allDay: boolean | null;
	},
	draft: QuickCreateDraft,
): CreateFromAssistantArgs => ({
	actionability: payload.actionability,
	type: payload.type,
	title: payload.title,
	summary: payload.summary,
	location: payload.location,
	ownerUserId: payload.ownerUserId,
	dueAt: payload.dueAt,
	startAt: payload.startAt,
	endAt: payload.endAt,
	allDay: payload.allDay,
	confidenceScore: draft.confidenceScore,
	requiresReview: draft.requiresReview,
	ambiguousTimingText: draft.ambiguousTimingText,
	evidenceText: draft.evidenceText,
});

// Resolved, human-readable date label for a draft card (mirrors getCandidateDate).
export const getDraftDateLabel = (draft: QuickCreateDraft): string | null => {
	if (draft.startAt !== null) {
		return formatItemDateLabel({
			startAt: draft.startAt,
			endAt: draft.endAt ?? undefined,
			allDay: draft.allDay ?? undefined,
		});
	}
	if (draft.dueAt !== null) {
		return formatItemDateLabel({
			dueAt: draft.dueAt,
			allDay: draft.allDay ?? undefined,
		});
	}
	if (draft.allDay) return "All day";
	return null;
};
