import { saveMessage as saveAgentMessage } from "@convex-dev/agent";
import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	applyAssign,
	applyCreateItem,
	applyDismiss,
	applyRestore,
	applySetStatus,
	applyUpdateItem,
} from "../items";
import { normalizeActionability } from "./actionability";
import {
	ASSISTANT_BULK_ITEM_LIMIT,
	ASSISTANT_NAME,
	type AssistantProposal,
	type BulkItemPayload,
	type DraftItem,
	type EditableItemFields,
	type EditableItemPatch,
	type RestoreItemsPayload,
} from "./assistant_shared";
import { requireAssignableOwner, requireHouseholdMember } from "./helpers";
import { getAssistantTimingText } from "./item_read_model";
import { applyCreateSeries } from "./item_series_apply";

export function itemToEditableFields(item: Doc<"items">): EditableItemFields {
	return {
		actionability: normalizeActionability(item.actionability),
		type: item.type,
		title: item.title,
		summary: item.summary ?? null,
		location: item.location ?? null,
		ownerUserId: item.ownerUserId ?? null,
		kidId: item.kidId ?? null,
		dueAt: item.dueAt ?? null,
		startAt: item.startAt ?? null,
		endAt: item.endAt ?? null,
		allDay: item.allDay ?? null,
	};
}

export function mergeEditableFields(
	base: EditableItemFields,
	patch: EditableItemPatch,
): EditableItemFields {
	return {
		...base,
		...patch,
		ownerUserId:
			patch.ownerUserId === undefined ? base.ownerUserId : patch.ownerUserId,
		kidId: patch.kidId === undefined ? base.kidId : patch.kidId,
	};
}

export function normalizeDraftItem(value: DraftItem): DraftItem {
	return {
		...value,
		summary: value.summary ?? null,
		location: value.location ?? null,
		ownerUserId: value.ownerUserId ?? null,
		kidId: value.kidId ?? null,
		dueAt: value.dueAt ?? null,
		startAt: value.startAt ?? null,
		endAt: value.endAt ?? null,
		allDay: value.allDay ?? null,
		confidenceScore: value.confidenceScore ?? null,
		ambiguousTimingText: value.ambiguousTimingText ?? null,
		evidenceText: value.evidenceText ?? null,
	};
}

export function proposalSummary(kind: AssistantProposal["kind"], count = 1) {
	if (kind === "createItems") {
		return count === 1
			? "Created a pending proposal to add 1 item."
			: `Created a pending proposal to add ${count} items.`;
	}
	if (kind === "updateItem")
		return "Created a pending proposal to update the item.";
	if (kind === "setStatus")
		return "Created a pending proposal to change item status.";
	if (kind === "assign")
		return "Created a pending proposal to change item ownership.";
	if (kind === "dismiss")
		return "Created a pending proposal to dismiss the item.";
	if (kind === "bulkItemAction") {
		return count === 1
			? "Created a pending proposal to update 1 item."
			: `Created a pending proposal to update ${count} items.`;
	}
	return count === 1
		? "Created a pending proposal to restore 1 item."
		: `Created a pending proposal to restore ${count} items.`;
}

export async function proposalAppliedAcknowledgement(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	resultItemIds: Id<"items">[],
	editedPayload: unknown,
) {
	if (proposal.kind === "createItems") {
		const payload = readCreateItemsPayload(editedPayload ?? proposal.payload);
		const count = resultItemIds.length || payload.drafts.length;
		const titleSummary = formatTitleSummary(
			payload.drafts.map((draft) => draft.title),
		);
		return titleSummary
			? `Done — I added ${count} item${count === 1 ? "" : "s"}: ${titleSummary}.`
			: `Done — I added ${count} item${count === 1 ? "" : "s"}.`;
	}
	if (proposal.kind === "bulkItemAction") {
		const payload = readBulkItemPayload(proposal.payload);
		const count = resultItemIds.length || payload.itemIds.length;
		return `Done — I ${bulkOperationPastTense(payload)} ${count} item${count === 1 ? "" : "s"}.`;
	}
	if (proposal.kind === "restoreItems") {
		const payload = readRestoreItemsPayload(proposal.payload);
		const count = resultItemIds.length || payload.itemIds.length;
		return `Done — I restored ${count} item${count === 1 ? "" : "s"}.`;
	}
	return proposalAppliedAcknowledgementForItem(
		ctx,
		proposal,
		resultItemIds[0],
		editedPayload,
	);
}

async function proposalAppliedAcknowledgementForItem(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	itemId: Id<"items"> | undefined,
	editedPayload: unknown,
) {
	const itemTitle = await getItemTitleForAcknowledgement(ctx, itemId);
	const itemLabel = itemTitle ? `the item "${itemTitle}"` : "the item";

	if (proposal.kind === "updateItem") {
		const payload = readUpdateItemPayload(proposal.payload, editedPayload);
		const fieldSummary = formatFieldSummary(Object.keys(payload.fields));
		return fieldSummary
			? `Done — I updated ${itemLabel}: ${fieldSummary}.`
			: `Done — I updated ${itemLabel}.`;
	}
	if (proposal.kind === "setStatus") {
		const payload = readSetStatusPayload(editedPayload ?? proposal.payload);
		return `Done — I marked ${itemLabel} as ${payload.status}.`;
	}
	if (proposal.kind === "assign") {
		const payload = readAssignPayload(editedPayload ?? proposal.payload);
		return payload.ownerUserId
			? `Done — I assigned ${itemLabel}.`
			: `Done — I unassigned ${itemLabel}.`;
	}
	return `Done — I dismissed ${itemLabel}.`;
}

function bulkOperationPastTense(payload: BulkItemPayload) {
	if (payload.operation === "assign") {
		return payload.ownerUserId ? "assigned" : "unassigned";
	}
	if (payload.operation === "setStatus") {
		return payload.status ? `marked as ${payload.status}` : "updated";
	}
	if (payload.operation === "dismiss") return "dismissed";
	return "updated";
}

async function getItemTitleForAcknowledgement(
	ctx: MutationCtx,
	itemId: Id<"items"> | undefined,
) {
	if (!itemId) return null;
	const item = await ctx.db.get(itemId);
	return item ? cleanSummaryText(item.title) : null;
}

function formatTitleSummary(titles: string[]) {
	return formatNaturalList(
		titles
			.map(cleanSummaryText)
			.filter((title): title is string => Boolean(title))
			.map((title) => `"${title}"`),
	);
}

function formatFieldSummary(fields: string[]) {
	return formatNaturalList(
		fields
			.map((field) => EDITABLE_FIELD_LABELS[field] ?? field)
			.map(cleanSummaryText)
			.filter((field): field is string => Boolean(field)),
	);
}

function formatNaturalList(values: string[], limit = 3) {
	if (values.length === 0) return null;
	const visible = values.slice(0, limit);
	const remaining = values.length - visible.length;
	const parts = remaining > 0 ? [...visible, `${remaining} more`] : visible;
	if (parts.length === 1) return parts[0];
	if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
	return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

export function cleanSummaryText(value: unknown) {
	if (typeof value !== "string") return null;
	const cleaned = value.trim().replace(/\s+/g, " ");
	return cleaned.length > 0 ? cleaned : null;
}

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

export async function requireProposalForCurrentUser(
	ctx: MutationCtx,
	proposalId: Id<"assistantProposals">,
) {
	const proposal = await ctx.db.get(proposalId);
	if (!proposal) throw new ConvexError("Proposal not found");
	const membership = await requireHouseholdMember(ctx, proposal.householdId);
	if (
		membership.status !== "active" ||
		membership.userId !== proposal.actorUserId
	) {
		throw new ConvexError("Proposal belongs to another user");
	}
	return proposal;
}

export async function confirmProposalForUser(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	args: {
		editedPayload?: unknown;
		saveAcknowledgement: boolean;
	},
) {
	if (proposal.status === "applied") {
		return {
			status: "applied" as const,
			resultItemIds: proposal.resultItemIds ?? [],
			acknowledgement: null,
		};
	}
	if (proposal.status === "rejected") {
		return {
			status: "rejected" as const,
			resultItemIds: [],
			acknowledgement: null,
		};
	}
	if (proposal.status === "expired" || proposal.expiresAt <= Date.now()) {
		if (proposal.status === "pending") {
			await ctx.db.patch(proposal._id, {
				status: "expired",
				expiredAt: Date.now(),
			});
		}
		return {
			status: "expired" as const,
			resultItemIds: [],
			acknowledgement: null,
		};
	}
	if (proposal.status !== "pending") {
		return {
			status: proposal.status,
			resultItemIds: [],
			acknowledgement: null,
		};
	}

	const resultItemIds = await applyProposal(ctx, proposal, args.editedPayload);
	await ctx.db.patch(proposal._id, {
		status: "applied",
		appliedAt: Date.now(),
		resultItemIds,
	});
	const acknowledgement = await proposalAppliedAcknowledgement(
		ctx,
		proposal,
		resultItemIds,
		args.editedPayload,
	);
	if (args.saveAcknowledgement) {
		await saveAgentMessage(ctx, components.agent, {
			threadId: proposal.componentThreadId,
			userId: proposal.actorUserId,
			agentName: ASSISTANT_NAME,
			message: {
				role: "assistant",
				content: acknowledgement,
			},
		});
	}
	return { status: "applied" as const, resultItemIds, acknowledgement };
}

export async function rejectProposalForUser(
	ctx: MutationCtx,
	proposal: AssistantProposal,
): Promise<{ status: AssistantProposal["status"] }> {
	if (proposal.status === "pending") {
		await ctx.db.patch(proposal._id, {
			status: "rejected",
			rejectedAt: Date.now(),
		});
		return { status: "rejected" as const };
	}
	return { status: proposal.status };
}

async function applyProposal(
	ctx: MutationCtx,
	proposal: AssistantProposal,
	editedPayload: unknown,
) {
	if (proposal.kind === "createItems") {
		const payload = readCreateItemsPayload(editedPayload ?? proposal.payload);
		const resultItemIds: Id<"items">[] = [];
		for (const draft of payload.drafts) {
			const fields = normalizeDraftItem(draft);
			await requireAssignableOwner(
				ctx,
				proposal.householdId,
				fields.ownerUserId ?? undefined,
			);
			const eventData = {
				createdVia: "assistant",
				proposalId: proposal._id,
				...(fields.requiresReview ? { requiresReview: "true" } : {}),
				...(fields.ambiguousTimingText
					? { ambiguousTimingText: fields.ambiguousTimingText }
					: {}),
			};
			if (fields.recurrence) {
				const { itemId } = await applyCreateSeries(ctx, {
					householdId: proposal.householdId,
					actorUserId: proposal.actorUserId,
					fields,
					recurrence: fields.recurrence,
					allowUnassigned: true,
					origin: "ai",
					createdVia: "assistant",
					eventSummary: "Created from assistant",
					eventData,
				});
				resultItemIds.push(itemId);
				continue;
			}
			const { itemId } = await applyCreateItem(ctx, {
				householdId: proposal.householdId,
				actorUserId: proposal.actorUserId,
				fields,
				allowUnassigned: true,
				origin: "ai",
				createdVia: "assistant",
				confidenceScore: fields.confidenceScore ?? undefined,
				evidenceText: fields.evidenceText ?? undefined,
				eventSummary: "Created from assistant",
				eventData,
			});
			resultItemIds.push(itemId);
		}
		return resultItemIds;
	}

	if (proposal.kind === "updateItem") {
		const payload = readUpdateItemPayload(proposal.payload, editedPayload);
		const item = await requireProposalItem(ctx, payload.itemId, proposal);
		const fields = mergeEditableFields(
			itemToEditableFields(item),
			payload.fields,
		);
		await requireAssignableOwner(
			ctx,
			proposal.householdId,
			fields.ownerUserId ?? undefined,
		);
		const { itemId } = await applyUpdateItem(ctx, {
			item,
			itemId: payload.itemId,
			actorUserId: proposal.actorUserId,
			fields,
		});
		return [itemId];
	}

	if (proposal.kind === "setStatus") {
		const payload = readSetStatusPayload(editedPayload ?? proposal.payload);
		const item = await requireProposalItem(ctx, payload.itemId, proposal);
		const { itemId } = await applySetStatus(ctx, {
			item,
			itemId: payload.itemId,
			actorUserId: proposal.actorUserId,
			status: payload.status,
		});
		return [itemId];
	}

	if (proposal.kind === "assign") {
		const payload = readAssignPayload(editedPayload ?? proposal.payload);
		const item = await requireProposalItem(ctx, payload.itemId, proposal);
		await requireAssignableOwner(
			ctx,
			proposal.householdId,
			payload.ownerUserId ?? undefined,
		);
		const { itemId } = await applyAssign(ctx, {
			item,
			itemId: payload.itemId,
			actorUserId: proposal.actorUserId,
			ownerUserId: payload.ownerUserId,
		});
		return [itemId];
	}

	if (proposal.kind === "bulkItemAction") {
		const payload = readBulkItemPayload(proposal.payload);
		if (payload.operation === "assign") {
			await requireAssignableOwner(
				ctx,
				proposal.householdId,
				payload.ownerUserId ?? undefined,
			);
		}
		const resultItemIds: Id<"items">[] = [];
		for (const itemId of payload.itemIds) {
			const item = await requireProposalItem(ctx, itemId, proposal);
			if (payload.operation === "assign") {
				const result = await applyAssign(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
					ownerUserId: payload.ownerUserId ?? null,
				});
				resultItemIds.push(result.itemId);
			} else if (payload.operation === "setStatus") {
				if (!payload.status) {
					throw new ConvexError("Bulk status proposal is missing a status");
				}
				const result = await applySetStatus(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
					status: payload.status,
				});
				resultItemIds.push(result.itemId);
			} else if (payload.operation === "dismiss") {
				const result = await applyDismiss(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
				});
				resultItemIds.push(result.itemId);
			} else {
				const fields = mergeEditableFields(
					itemToEditableFields(item),
					payload.fields ?? {},
				);
				await requireAssignableOwner(
					ctx,
					proposal.householdId,
					fields.ownerUserId ?? undefined,
				);
				const result = await applyUpdateItem(ctx, {
					item,
					itemId,
					actorUserId: proposal.actorUserId,
					fields,
				});
				resultItemIds.push(result.itemId);
			}
		}
		return resultItemIds;
	}

	if (proposal.kind === "restoreItems") {
		const payload = readRestoreItemsPayload(proposal.payload);
		const resultItemIds: Id<"items">[] = [];
		for (const itemId of payload.itemIds) {
			const item = await requireProposalItem(ctx, itemId, proposal);
			const result = await applyRestore(ctx, {
				item,
				itemId,
				actorUserId: proposal.actorUserId,
				status: payload.status,
			});
			resultItemIds.push(result.itemId);
		}
		return resultItemIds;
	}

	const payload = readDismissPayload(editedPayload ?? proposal.payload);
	const item = await requireProposalItem(ctx, payload.itemId, proposal);
	const { itemId } = await applyDismiss(ctx, {
		item,
		itemId: payload.itemId,
		actorUserId: proposal.actorUserId,
	});
	return [itemId];
}

async function requireProposalItem(
	ctx: MutationCtx,
	itemId: Id<"items">,
	proposal: AssistantProposal,
) {
	const item = await ctx.db.get(itemId);
	if (!item) throw new ConvexError("Item not found");
	if (item.householdId !== proposal.householdId) {
		throw new ConvexError("Item belongs to another household");
	}
	return item;
}

export function readCreateItemsPayload(value: unknown): {
	drafts: DraftItem[];
} {
	if (
		typeof value !== "object" ||
		value === null ||
		!("drafts" in value) ||
		!Array.isArray((value as { drafts: unknown }).drafts)
	) {
		throw new ConvexError("Invalid create-items proposal payload");
	}
	return {
		drafts: (value as { drafts: DraftItem[] }).drafts.map(normalizeDraftItem),
	};
}

function readUpdateItemPayload(
	payload: unknown,
	editedPayload: unknown,
): { itemId: Id<"items">; fields: EditableItemPatch } {
	const base = payload as {
		itemId?: Id<"items">;
		fields?: EditableItemPatch;
	};
	if (!base.itemId) throw new ConvexError("Invalid update proposal payload");
	const edited = editedPayload as { fields?: EditableItemPatch } | undefined;
	return {
		itemId: base.itemId,
		fields: edited?.fields ?? base.fields ?? {},
	};
}

export function readSetStatusPayload(value: unknown): {
	itemId: Id<"items">;
	status: "new" | "active" | "done";
} {
	const payload = value as {
		itemId?: Id<"items">;
		status?: "new" | "active" | "done";
	};
	if (!payload.itemId || !payload.status) {
		throw new ConvexError("Invalid set-status proposal payload");
	}
	return { itemId: payload.itemId, status: payload.status };
}

export function readAssignPayload(value: unknown): {
	itemId: Id<"items">;
	ownerUserId: Id<"users"> | null;
} {
	const payload = value as {
		itemId?: Id<"items">;
		ownerUserId?: Id<"users"> | null;
	};
	if (!payload.itemId) throw new ConvexError("Invalid assign proposal payload");
	return {
		itemId: payload.itemId,
		ownerUserId: payload.ownerUserId ?? null,
	};
}

function readDismissPayload(value: unknown): { itemId: Id<"items"> } {
	const payload = value as { itemId?: Id<"items"> };
	if (!payload.itemId)
		throw new ConvexError("Invalid dismiss proposal payload");
	return { itemId: payload.itemId };
}

export function readBulkItemPayload(value: unknown): BulkItemPayload {
	const payload = value as Partial<BulkItemPayload> | null;
	if (!payload) throw new ConvexError("Invalid bulk item proposal payload");
	if (
		!payload.operation ||
		!Array.isArray(payload.itemIds) ||
		payload.itemIds.length === 0 ||
		payload.itemIds.length > ASSISTANT_BULK_ITEM_LIMIT
	) {
		throw new ConvexError("Invalid bulk item proposal payload");
	}
	if (payload.operation === "setStatus" && !payload.status) {
		throw new ConvexError("Invalid bulk status proposal payload");
	}
	if (
		payload.operation === "updateFields" &&
		(!payload.fields || Object.keys(payload.fields).length === 0)
	) {
		throw new ConvexError("Invalid bulk update proposal payload");
	}
	return {
		operation: payload.operation,
		itemIds: payload.itemIds,
		ownerUserId: payload.ownerUserId ?? null,
		status: payload.status,
		fields: payload.fields,
		preview: Array.isArray(payload.preview) ? payload.preview : [],
	};
}

export function readRestoreItemsPayload(value: unknown): RestoreItemsPayload {
	const payload = value as Partial<RestoreItemsPayload> | null;
	if (
		!payload ||
		!Array.isArray(payload.itemIds) ||
		payload.itemIds.length === 0 ||
		payload.itemIds.length > ASSISTANT_BULK_ITEM_LIMIT
	) {
		throw new ConvexError("Invalid restore proposal payload");
	}
	return {
		itemIds: payload.itemIds,
		status: payload.status ?? "new",
		preview: Array.isArray(payload.preview) ? payload.preview : [],
	};
}

export function assertBulkItemLimit(itemIds: Id<"items">[]) {
	if (itemIds.length === 0) throw new ConvexError("Choose at least one item");
	if (itemIds.length > ASSISTANT_BULK_ITEM_LIMIT) {
		throw new ConvexError(
			`Bulk proposals can include at most ${ASSISTANT_BULK_ITEM_LIMIT} items; narrow the request first.`,
		);
	}
}

export async function loadProposalItemsForPreview(
	ctx: MutationCtx,
	householdId: Id<"households">,
	itemIds: Id<"items">[],
) {
	assertBulkItemLimit(itemIds);
	const items: Doc<"items">[] = [];
	for (const itemId of itemIds) {
		const item = await ctx.db.get(itemId);
		if (!item || item.householdId !== householdId) {
			throw new ConvexError("Item not found");
		}
		items.push(item);
	}
	return items;
}

export function itemPreview(items: Doc<"items">[]) {
	return items.map((item) => ({
		itemId: item._id,
		title: item.title,
	}));
}

function proposalTargetTitleFromDiff(
	proposal: AssistantProposal,
): string | undefined {
	const diff = proposal.diff as
		| {
				before?: { title?: unknown };
				after?: { title?: unknown };
		  }
		| undefined;
	const title = diff?.after?.title ?? diff?.before?.title;
	return typeof title === "string" && title.trim().length > 0
		? title
		: undefined;
}

type PendingProposalToolContext = {
	timezone?: string;
	currentUserId?: Id<"users">;
	ownerNames?: ReadonlyMap<string, string>;
};

function describeProposalOwner(
	ownerUserId: Id<"users"> | null | undefined,
	context: PendingProposalToolContext,
) {
	return {
		ownerUserId: ownerUserId ?? null,
		ownerName:
			ownerUserId === undefined || ownerUserId === null
				? null
				: (context.ownerNames?.get(ownerUserId) ?? null),
		ownerIsCurrentUser:
			ownerUserId !== undefined &&
			ownerUserId !== null &&
			ownerUserId === context.currentUserId,
	};
}

export function describePendingProposalForTool(
	proposal: AssistantProposal,
	context: PendingProposalToolContext = {},
) {
	const timezone = context.timezone ?? "UTC";
	const targetTitle = proposalTargetTitleFromDiff(proposal) ?? null;
	const base = {
		proposalId: proposal._id,
		kind: proposal.kind,
		createdAt: proposal.createdAt,
		expiresAt: proposal.expiresAt,
	};
	if (proposal.kind === "createItems") {
		const { drafts } = readCreateItemsPayload(proposal.payload);
		return {
			...base,
			drafts: drafts.map((draft, draftIndex) => ({
				draftIndex,
				title: draft.title,
				summary: draft.summary,
				location: draft.location,
				type: draft.type,
				actionability: draft.actionability,
				...describeProposalOwner(draft.ownerUserId, context),
				dueAt: draft.dueAt,
				startAt: draft.startAt,
				endAt: draft.endAt,
				allDay: draft.allDay,
				timingText: getAssistantTimingText(draft, timezone),
			})),
		};
	}
	if (proposal.kind === "updateItem") {
		const payload = proposal.payload as {
			itemId?: Id<"items">;
			fields?: EditableItemPatch;
		};
		return {
			...base,
			targetItemId: payload.itemId ?? null,
			targetTitle,
			fields: payload.fields ?? {},
			timingText: getAssistantTimingText(payload.fields ?? {}, timezone),
		};
	}
	if (proposal.kind === "assign") {
		const payload = readAssignPayload(proposal.payload);
		return {
			...base,
			targetItemId: payload.itemId,
			targetTitle,
			...describeProposalOwner(payload.ownerUserId, context),
		};
	}
	if (proposal.kind === "setStatus") {
		const payload = readSetStatusPayload(proposal.payload);
		return {
			...base,
			targetItemId: payload.itemId,
			targetTitle,
			status: payload.status,
		};
	}
	if (proposal.kind === "bulkItemAction") {
		const payload = readBulkItemPayload(proposal.payload);
		return {
			...base,
			operation: payload.operation,
			itemIds: payload.itemIds,
			itemCount: payload.itemIds.length,
			...describeProposalOwner(payload.ownerUserId, context),
			status: payload.status ?? null,
			fields: payload.fields ?? {},
			preview: payload.preview,
		};
	}
	if (proposal.kind === "restoreItems") {
		const payload = readRestoreItemsPayload(proposal.payload);
		return {
			...base,
			itemIds: payload.itemIds,
			itemCount: payload.itemIds.length,
			status: payload.status,
			preview: payload.preview,
		};
	}
	const payload = readDismissPayload(proposal.payload);
	return {
		...base,
		targetItemId: payload.itemId,
		targetTitle,
	};
}
