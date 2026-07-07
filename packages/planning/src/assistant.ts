// Cross-platform helpers for the "Ask" assistant surface (web + mobile):
// proposal labels/summaries/diffs, the natural-language draft shape, and the
// data-aware suggestion chips. Pure TypeScript — no React, no DOM — so both
// apps render identical labels/diffs and capture identical drafts. Web and
// mobile import these from `@solenne/planning`; web's askShared/quickCreateShared
// re-export from here so existing web import sites stay unchanged.

import { formatItemDateLabel } from "@solenne/items";
import {
	describeRecurrence,
	type RecurrenceRuleArg,
} from "@solenne/recurrence";
import type {
	CreateItemDraft,
	EditablePlanningPayload,
	ItemTypeValue,
} from "./index";

// --- Proposals --------------------------------------------------------------

export type ProposalKind =
	| "createItems"
	| "updateItem"
	| "setStatus"
	| "assign"
	| "dismiss"
	| "bulkItemAction"
	| "restoreItems";

// Pending proposal as returned by assistant.listPendingProposals. payload/diff
// are intentionally loose (their shape depends on `kind`); the helpers below
// read them defensively. Id fields are parameterized so web can keep its branded
// Id types while mobile (which talks to Convex through `anyApi`) uses plain
// strings.
export type AssistantProposal<
	TProposalId extends string = string,
	THouseholdId extends string = string,
	TItemId extends string = string,
> = {
	_id: TProposalId;
	householdId: THouseholdId;
	kind: ProposalKind;
	// biome-ignore lint/suspicious/noExplicitAny: payload shape is kind-dependent
	payload: any;
	diff?: {
		// biome-ignore lint/suspicious/noExplicitAny: diff values are kind-dependent
		before?: Record<string, any>;
		// biome-ignore lint/suspicious/noExplicitAny: diff values are kind-dependent
		after?: any;
	};
	targetItemId?: TItemId;
	expiresAt: number;
};

export const proposalKindLabel = (kind: ProposalKind): string => {
	switch (kind) {
		case "createItems":
			return "Add items";
		case "updateItem":
			return "Edit item";
		case "setStatus":
			return "Change status";
		case "assign":
			return "Assign";
		case "dismiss":
			return "Dismiss item";
		case "bulkItemAction":
			return "Update items";
		case "restoreItems":
			return "Restore items";
	}
};

// Short human-readable summary of what a proposal will do, for the card heading.
// Single-item edit proposals (update/assign/status/dismiss) name the item so the
// card always says *which* task is changing — never a bare "Assign this item".
export const proposalSummary = (proposal: AssistantProposal): string => {
	const { kind, payload } = proposal;
	if (kind === "createItems") {
		const count = Array.isArray(payload?.drafts) ? payload.drafts.length : 0;
		if (count === 1 && typeof payload.drafts[0]?.title === "string") {
			return `Add "${payload.drafts[0].title}"`;
		}
		return `Add ${count} item${count === 1 ? "" : "s"}`;
	}
	const title = proposalTargetTitle(proposal);
	if (kind === "updateItem") {
		return title ? `Update "${title}"` : "Update this item";
	}
	if (kind === "setStatus") {
		const status = String(payload?.status ?? "");
		return title ? `Mark "${title}" as ${status}` : `Mark as ${status}`;
	}
	if (kind === "assign") {
		const assigning = Boolean(payload?.ownerUserId);
		if (title) return assigning ? `Assign "${title}"` : `Unassign "${title}"`;
		return assigning ? "Assign this item" : "Unassign this item";
	}
	if (kind === "bulkItemAction") return bulkProposalSummary(payload);
	if (kind === "restoreItems") {
		const count = proposalItemCount(payload);
		return `Restore ${count} item${count === 1 ? "" : "s"}`;
	}
	return title ? `Dismiss "${title}"` : "Dismiss this item";
};

// Title of the single item a write proposal targets, read from the diff snapshot
// the backend records at proposal time (updateItem ships the full field set;
// assign/status/dismiss carry an unchanged `title` alongside the changed field).
// Returns null for proposals that don't target one item (bulk/restore use preview
// titles instead), so callers can fall back to generic copy.
export const proposalTargetTitle = (
	proposal: AssistantProposal,
): string | null =>
	titleFromDiff(proposal.diff?.after) ?? titleFromDiff(proposal.diff?.before);

const titleFromDiff = (side: unknown): string | null => {
	if (typeof side !== "object" || side === null) return null;
	const title = (side as Record<string, unknown>).title;
	return typeof title === "string" && title.trim().length > 0 ? title : null;
};

export type ProposalDiffRow = {
	key: string;
	label: string;
	before: string;
	after: string;
};

export type OwnerNameResolver = (
	ownerUserId: string | null | undefined,
) => string | null;

export type KidNameResolver = (
	kidId: string | null | undefined,
) => string | null;

// Sensible reading order for the changed-field list (most meaningful first).
const DIFF_FIELD_ORDER = [
	"title",
	"type",
	"actionability",
	"dueAt",
	"startAt",
	"endAt",
	"allDay",
	"recurrence",
	"location",
	"summary",
	"ownerUserId",
	"kidId",
] as const;

// Flatten a proposal diff into before→after rows for display — but only for
// fields that actually changed. The backend ships the full editable field set
// in `diff.before`/`diff.after` (so unchanged fields like `allDay: true → true`
// are present); surfacing those was the main source of clutter, so we drop them
// here and render friendly labels/values instead of raw keys and timestamps.
export const proposalDiffRows = (
	proposal: AssistantProposal,
	resolveOwnerName?: OwnerNameResolver,
	resolveKidName?: KidNameResolver,
): ProposalDiffRow[] => {
	const diff = proposal.diff;
	if (!diff) return [];
	// createItems diff.after is an array of draft previews — rendered as item
	// previews rather than a field diff.
	if (proposal.kind === "createItems") return [];
	if (proposal.kind === "bulkItemAction") {
		return bulkProposalDiffRows(
			proposal.payload,
			resolveOwnerName,
			resolveKidName,
		);
	}
	if (proposal.kind === "restoreItems") {
		return restoreProposalDiffRows(proposal.payload);
	}
	const before = (diff.before ?? {}) as Record<string, unknown>;
	const after = (diff.after ?? {}) as Record<string, unknown>;
	const keys = DIFF_FIELD_ORDER.filter((key) => key in before || key in after);
	const rows: ProposalDiffRow[] = [];
	for (const key of keys) {
		if (diffValuesEqual(key, before[key], after[key])) continue;
		rows.push({
			key,
			label: DIFF_FIELD_LABELS[key] ?? key,
			before: formatDiffValue(
				key,
				before[key],
				before,
				resolveOwnerName,
				resolveKidName,
			),
			after: formatDiffValue(
				key,
				after[key],
				after,
				resolveOwnerName,
				resolveKidName,
			),
		});
	}
	return rows;
};

const proposalItemCount = (payload: unknown): number => {
	if (typeof payload !== "object" || payload === null) return 0;
	const itemIds = (payload as { itemIds?: unknown }).itemIds;
	if (Array.isArray(itemIds)) return itemIds.length;
	const preview = (payload as { preview?: unknown }).preview;
	if (Array.isArray(preview)) return preview.length;
	return 0;
};

const previewSummary = (payload: unknown): string => {
	if (typeof payload !== "object" || payload === null) return "Selected items";
	const preview = (payload as { preview?: unknown }).preview;
	if (!Array.isArray(preview)) return "Selected items";
	const titles = preview
		.map((entry) =>
			typeof entry === "object" && entry !== null
				? cleanSummaryText((entry as { title?: unknown }).title)
				: null,
		)
		.filter((title): title is string => Boolean(title));
	return formatNaturalList(
		titles.map((title) => `"${title}"`),
		3,
	) ?? "Selected items";
};

const bulkProposalSummary = (payload: unknown): string => {
	if (typeof payload !== "object" || payload === null) return "Update items";
	const record = payload as {
		operation?: unknown;
		ownerUserId?: unknown;
		status?: unknown;
	};
	const count = proposalItemCount(payload);
	const itemLabel = `${count} item${count === 1 ? "" : "s"}`;
	if (record.operation === "assign") {
		return record.ownerUserId ? `Assign ${itemLabel}` : `Unassign ${itemLabel}`;
	}
	if (record.operation === "setStatus") {
		return `Mark ${itemLabel} as ${String(record.status ?? "")}`;
	}
	if (record.operation === "dismiss") return `Dismiss ${itemLabel}`;
	return `Update ${itemLabel}`;
};

const bulkProposalDiffRows = (
	payload: unknown,
	resolveOwnerName?: OwnerNameResolver,
	resolveKidName?: KidNameResolver,
): ProposalDiffRow[] => {
	if (typeof payload !== "object" || payload === null) return [];
	const record = payload as {
		operation?: unknown;
		ownerUserId?: unknown;
		status?: unknown;
		fields?: unknown;
	};
	const rows: ProposalDiffRow[] = [
		{
			key: "items",
			label: "Items",
			before: "Selected",
			after: previewSummary(payload),
		},
	];
	if (record.operation === "assign") {
		rows.push({
			key: "ownerUserId",
			label: "Assigned to",
			before: "Mixed",
			after: formatDiffValue(
				"ownerUserId",
				record.ownerUserId,
				{},
				resolveOwnerName,
			),
		});
		return rows;
	}
	if (record.operation === "setStatus") {
		rows.push({
			key: "status",
			label: "Status",
			before: "Mixed",
			after: String(record.status ?? "Updated"),
		});
		return rows;
	}
	if (record.operation === "dismiss") {
		rows.push({
			key: "status",
			label: "Status",
			before: "Mixed",
			after: "Dismissed",
		});
		return rows;
	}
	const fields =
		typeof record.fields === "object" && record.fields !== null
			? (record.fields as Record<string, unknown>)
			: {};
	for (const key of DIFF_FIELD_ORDER) {
		if (!(key in fields)) continue;
		rows.push({
			key,
			label: DIFF_FIELD_LABELS[key] ?? key,
			before: "Mixed",
			after: formatDiffValue(
				key,
				fields[key],
				fields,
				resolveOwnerName,
				resolveKidName,
			),
		});
	}
	return rows;
};

const restoreProposalDiffRows = (payload: unknown): ProposalDiffRow[] => {
	const count = proposalItemCount(payload);
	const status =
		typeof payload === "object" &&
		payload !== null &&
		typeof (payload as { status?: unknown }).status === "string"
			? (payload as { status: string }).status
			: "new";
	return [
		{
			key: "items",
			label: "Items",
			before: "Dismissed",
			after: previewSummary(payload),
		},
		{
			key: "status",
			label: "Status",
			before: "Dismissed",
			after: `${status} (${count} item${count === 1 ? "" : "s"})`,
		},
	];
};

// null / undefined / "" all read as "empty" — a change from one of those to
// another isn't a real edit and shouldn't surface as a row.
const isEmptyValue = (value: unknown): boolean =>
	value === null || value === undefined || value === "";

const diffValuesEqual = (
	key: string,
	before: unknown,
	after: unknown,
): boolean => {
	// Persisted timed items may omit allDay, while proposal patches normalize it
	// to false. Both mean "specific time", so this is not a visible change.
	if (key === "allDay") return (before === true) === (after === true);
	if (isEmptyValue(before) && isEmptyValue(after)) return true;
	// Recurrence rules are plain objects; compare structurally.
	if (key === "recurrence") {
		return JSON.stringify(before ?? null) === JSON.stringify(after ?? null);
	}
	return before === after;
};

// Title-case labels for the change list.
const DIFF_FIELD_LABELS: Record<string, string> = {
	title: "Title",
	type: "Type",
	actionability: "Category",
	dueAt: "Due",
	startAt: "Starts",
	endAt: "Ends",
	allDay: "Timing",
	recurrence: "Repeats",
	location: "Location",
	summary: "Notes",
	ownerUserId: "Assigned to",
	kidId: "Kid",
};

const ACTIONABILITY_LABELS: Record<string, string> = {
	action: "Needs action",
	fyi: "Just so you know",
};

const formatTimestamp = (value: number, allDay: boolean): string => {
	const date = new Date(value);
	return allDay
		? date.toLocaleDateString("en-US", {
				weekday: "short",
				month: "short",
				day: "numeric",
			})
		: date.toLocaleString("en-US", {
				weekday: "short",
				month: "short",
				day: "numeric",
				hour: "numeric",
				minute: "2-digit",
			});
};

const capitalize = (value: string): string =>
	value.length === 0 ? value : value[0].toUpperCase() + value.slice(1);

const formatDiffValue = (
	key: string,
	value: unknown,
	record: Record<string, unknown>,
	resolveOwnerName?: OwnerNameResolver,
	resolveKidName?: KidNameResolver,
): string => {
	if (key === "ownerUserId") {
		if (isEmptyValue(value)) return "Unassigned";
		const name = resolveOwnerName?.(value as string);
		return name ?? "Assigned";
	}
	if (key === "kidId") {
		if (isEmptyValue(value)) return "No kid";
		const name = resolveKidName?.(value as string);
		return name ?? "Tagged";
	}
	if (isEmptyValue(value)) return "—";
	if (key === "recurrence") {
		return typeof value === "object"
			? describeRecurrence(value as RecurrenceRuleArg)
			: String(value);
	}
	if (key === "allDay") return value ? "All-day" : "Specific time";
	if (key === "actionability" && typeof value === "string") {
		return ACTIONABILITY_LABELS[value] ?? value;
	}
	if (key === "type" && typeof value === "string") return capitalize(value);
	if (
		(key === "dueAt" || key === "startAt" || key === "endAt") &&
		typeof value === "number"
	) {
		return formatTimestamp(value, record.allDay === true);
	}
	return String(value);
};

export const proposalAppliedAcknowledgement = (
	proposal: AssistantProposal,
	resultItemCount: number,
	editedPayload?: { drafts?: QuickCreateDraft[] },
): string => {
	if (proposal.kind === "createItems") {
		const drafts = Array.isArray(editedPayload?.drafts)
			? editedPayload.drafts
			: Array.isArray(proposal.payload?.drafts)
				? proposal.payload.drafts
				: [];
		const payloadCount = drafts.length;
		const titleSummary = formatTitleSummary(
			drafts.map((draft: QuickCreateDraft) => draft.title),
		);
		const count = resultItemCount || payloadCount;
		return titleSummary
			? `Done — I added ${count} item${count === 1 ? "" : "s"}: ${titleSummary}.`
			: `Done — I added ${count} item${count === 1 ? "" : "s"}.`;
	}
	if (proposal.kind === "updateItem") {
		const fields = proposal.payload?.fields;
		const fieldSummary =
			typeof fields === "object" && fields !== null
				? formatFieldSummary(Object.keys(fields))
				: null;
		return fieldSummary
			? `Done — I updated the item: ${fieldSummary}.`
			: "Done — I updated the item.";
	}
	if (proposal.kind === "setStatus") {
		const status =
			typeof proposal.payload?.status === "string"
				? proposal.payload.status
				: null;
		return status
			? `Done — I marked the item as ${status}.`
			: "Done — I updated the status.";
	}
	if (proposal.kind === "assign") {
		return proposal.payload?.ownerUserId
			? "Done — I assigned the item."
			: "Done — I unassigned the item.";
	}
	if (proposal.kind === "bulkItemAction") {
		const count = resultItemCount || proposalItemCount(proposal.payload);
		return `Done — I ${bulkOperationPastTense(proposal.payload)} ${count} item${count === 1 ? "" : "s"}.`;
	}
	if (proposal.kind === "restoreItems") {
		const count = resultItemCount || proposalItemCount(proposal.payload);
		return `Done — I restored ${count} item${count === 1 ? "" : "s"}.`;
	}
	return "Done — I dismissed the item.";
};

const bulkOperationPastTense = (payload: unknown): string => {
	if (typeof payload !== "object" || payload === null) return "updated";
	const record = payload as {
		operation?: unknown;
		ownerUserId?: unknown;
		status?: unknown;
	};
	if (record.operation === "assign") {
		return record.ownerUserId ? "assigned" : "unassigned";
	}
	if (record.operation === "setStatus") {
		return typeof record.status === "string"
			? `marked as ${record.status}`
			: "updated";
	}
	if (record.operation === "dismiss") return "dismissed";
	return "updated";
};

const formatTitleSummary = (titles: string[]): string | null =>
	formatNaturalList(
		titles
			.map(cleanSummaryText)
			.filter((title): title is string => Boolean(title))
			.map((title) => `"${title}"`),
	);

const formatFieldSummary = (fields: string[]): string | null =>
	formatNaturalList(
		fields
			.map((field) => EDITABLE_FIELD_LABELS[field] ?? field)
			.map(cleanSummaryText)
			.filter((field): field is string => Boolean(field)),
	);

const formatNaturalList = (values: string[], limit = 3): string | null => {
	if (values.length === 0) return null;
	const visible = values.slice(0, limit);
	const remaining = values.length - visible.length;
	const parts = remaining > 0 ? [...visible, `${remaining} more`] : visible;
	if (parts.length === 1) return parts[0] ?? null;
	if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
	return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
};

const cleanSummaryText = (value: unknown): string | null => {
	if (typeof value !== "string") return null;
	const cleaned = value.trim().replace(/\s+/g, " ");
	return cleaned.length > 0 ? cleaned : null;
};

const EDITABLE_FIELD_LABELS: Record<string, string> = {
	actionability: "actionability",
	type: "type",
	title: "title",
	summary: "summary",
	location: "location",
	ownerUserId: "owner",
	dueAt: "due date",
	startAt: "start time",
	endAt: "end time",
	allDay: "all-day setting",
};

// --- Natural-language drafts ------------------------------------------------

// Shape of a single draft returned by `quickcreate.parse` (the `draftItemValidator`
// in convex/quickcreate.ts). Declared explicitly rather than derived from the
// generated API type so this module stays import-light and usable from tests.
export type QuickCreateDraft<
	TUserId extends string = string,
	TKidId extends string = string,
> = {
	actionability: "action" | "fyi";
	type: ItemTypeValue;
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: TUserId | null;
	// Optional so pre-kid-tags fixtures and payloads stay valid.
	kidId?: TKidId | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
	// Optional so pre-recurrence fixtures and stored proposals stay valid.
	recurrence?: RecurrenceRuleArg | null;
	confidenceScore: number | null;
	requiresReview: boolean;
	ambiguousTimingText: string | null;
	evidenceText: string | null;
};

// Arguments accepted by `items.createFromAssistant` (editable item fields plus
// the Quick-Create provenance/flag fields). `householdId` is supplied by the
// caller at mutation time.
export type CreateFromAssistantArgs<
	TUserId extends string = string,
	TKidId extends string = string,
> = {
	actionability: "action" | "fyi";
	type: ItemTypeValue;
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: TUserId | null;
	kidId?: TKidId | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
	recurrence?: RecurrenceRuleArg | null;
	confidenceScore?: number | null;
	requiresReview?: boolean;
	ambiguousTimingText?: string | null;
	evidenceText?: string | null;
	allowUnassigned?: boolean;
};

export const draftToCreateItemDraft = <
	TUserId extends string = string,
	TKidId extends string = string,
>(
	draft: QuickCreateDraft<TUserId, TKidId>,
): CreateItemDraft<TUserId, TKidId> => ({
	title: draft.title,
	summary: draft.summary ?? undefined,
	location: draft.location ?? undefined,
	ownerUserId: draft.ownerUserId ?? undefined,
	kidId: draft.kidId ?? undefined,
	itemType: draft.type,
	actionability: draft.actionability,
	allDay: draft.allDay ?? undefined,
	startAt: draft.startAt ?? undefined,
	endAt: draft.endAt ?? undefined,
	dueAt: draft.dueAt ?? undefined,
	recurrence: draft.recurrence ?? undefined,
});

export const draftToEditablePlanningPayload = <
	TUserId extends string = string,
	TKidId extends string = string,
>(
	draft: QuickCreateDraft<TUserId, TKidId>,
): EditablePlanningPayload<TUserId, TKidId> => ({
	actionability: draft.actionability,
	itemType: draft.type,
	type: draft.type,
	title: draft.title,
	summary: draft.summary,
	location: draft.location,
	ownerUserId: draft.ownerUserId ?? null,
	kidId: draft.kidId ?? null,
	dueAt: draft.dueAt,
	startAt: draft.startAt,
	endAt: draft.endAt,
	allDay: draft.allDay,
	recurrence: draft.recurrence ?? null,
});

export const buildEditedQuickCreateDraft = <
	TUserId extends string = string,
	TKidId extends string = string,
>(
	payload: EditablePlanningPayload<TUserId, TKidId>,
	originalDraft: QuickCreateDraft<TUserId, TKidId>,
): QuickCreateDraft<TUserId, TKidId> => ({
	actionability: payload.actionability,
	type: payload.type,
	title: payload.title,
	summary: payload.summary,
	location: payload.location,
	ownerUserId: payload.ownerUserId,
	kidId: payload.kidId,
	dueAt: payload.dueAt,
	startAt: payload.startAt,
	endAt: payload.endAt,
	allDay: payload.allDay,
	recurrence: payload.recurrence,
	confidenceScore: originalDraft.confidenceScore,
	requiresReview: originalDraft.requiresReview,
	ambiguousTimingText: originalDraft.ambiguousTimingText,
	evidenceText: originalDraft.evidenceText,
});

// Build the `createFromAssistant` payload from the (possibly edited) form plus the
// draft's provenance fields, so edits are honored while flags are still recorded.
export const buildCreateFromAssistantArgs = <
	TUserId extends string = string,
	TKidId extends string = string,
>(
	payload: {
		actionability: "action" | "fyi";
		type: ItemTypeValue;
		title: string;
		summary: string | null;
		location: string | null;
		ownerUserId: TUserId | null;
		kidId?: TKidId | null;
		dueAt: number | null;
		startAt: number | null;
		endAt: number | null;
		allDay: boolean | null;
		recurrence?: RecurrenceRuleArg | null;
	},
	draft: QuickCreateDraft<TUserId, TKidId>,
): CreateFromAssistantArgs<TUserId, TKidId> => ({
	actionability: payload.actionability,
	type: payload.type,
	title: payload.title,
	summary: payload.summary,
	location: payload.location,
	ownerUserId: payload.ownerUserId,
	kidId: payload.kidId ?? null,
	dueAt: payload.dueAt,
	startAt: payload.startAt,
	endAt: payload.endAt,
	allDay: payload.allDay,
	recurrence:
		payload.recurrence !== undefined
			? payload.recurrence
			: (draft.recurrence ?? null),
	confidenceScore: draft.confidenceScore,
	requiresReview: draft.requiresReview,
	ambiguousTimingText: draft.ambiguousTimingText,
	evidenceText: draft.evidenceText,
});

export const buildCreateItemsEditedPayload = <
	TUserId extends string = string,
	TKidId extends string = string,
>(
	drafts: QuickCreateDraft<TUserId, TKidId>[],
): { drafts: QuickCreateDraft<TUserId, TKidId>[] } => ({ drafts });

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

// Human "Repeats" label for a draft card, or null when the draft doesn't
// repeat. Weekly rules from quick-create always carry explicit weekdays, so
// the anchor-free label stays specific.
export const getDraftRecurrenceLabel = (
	draft: QuickCreateDraft,
): string | null =>
	draft.recurrence ? describeRecurrence(draft.recurrence) : null;

// --- Suggestion chips + capability/working copy -----------------------------

// Data-aware suggestion chips (PRD §9.4). `tone` distinguishes "asking" (read)
// from "doing" (write); `intent` selects the chip icon on the client. Mirrors the
// shape returned by `assistant.suggestChips`.
export type AskChipTone = "read" | "write";
export type AskChipIntent =
	| "overdue"
	| "dueSoon"
	| "unassigned"
	| "assignedToMe"
	| "thisWeek"
	| "addItem"
	| "reschedule"
	| "ask";

export type AskSuggestedChip = {
	id: string;
	label: string;
	tone: AskChipTone;
	intent: AskChipIntent;
};

// Loading-frame chips shown before `assistant.suggestChips` resolves (and for
// fresh households with no signals yet). Mirrors SUGGEST_CHIP_FALLBACKS on the
// backend so the row looks identical whether served live or from this default.
export const DEFAULT_ASK_CHIPS: readonly AskSuggestedChip[] = [
	{
		id: "fb-week",
		label: "What's due this week?",
		tone: "read",
		intent: "thisWeek",
	},
	{
		id: "fb-mine",
		label: "What's assigned to me?",
		tone: "read",
		intent: "assignedToMe",
	},
	{
		id: "fb-add",
		label: "Add: pay school fees Friday",
		tone: "write",
		intent: "addItem",
	},
	{
		id: "fb-move",
		label: "Move dentist to Friday",
		tone: "write",
		intent: "reschedule",
	},
];

// "What can Solenne do?" disclosure content (PRD §9.4) — household-flavored,
// emoji-sectioned, mirroring the assistant's own capability framing.
export const CAPABILITY_SECTIONS: ReadonlyArray<{
	emoji: string;
	title: string;
	detail: string;
}> = [
	{
		emoji: "📅",
		title: "Plan & track",
		detail: "“What's due this week?” — deadlines, events, and reminders.",
	},
	{
		emoji: "✅",
		title: "Capture tasks",
		detail: "“Add: pay school fees Friday” — just say it in plain language.",
	},
	{
		emoji: "👤",
		title: "Assign & organize",
		detail: "Hand any item to someone in your household.",
	},
	{
		emoji: "✏️",
		title: "Edit & reschedule",
		detail: "“Move dentist to Friday” and tidy up the details.",
	},
	{
		emoji: "🔒",
		title: "Always confirms",
		detail: "You'll see every change before it's saved.",
	},
];

// Rotating "working" statements shown while a turn is in flight (PRD §9.3).
// The first entry is always "Thinking…" so the cue reads sensibly the instant
// it appears (and before any rotation kicks in). The rest are warm, household-
// flavored phrases that hint at what Solenne is doing without over-promising a
// specific step — the model's tool sequence isn't surfaced to the client, so
// these stay intentionally generic. Easy to workshop: edit this list.
export const ASK_WORKING_STATEMENTS: readonly string[] = [
	"Thinking…",
	"Reading your household…",
	"Checking your items…",
	"Working out the details…",
	"Putting it together…",
	"Almost there…",
];
