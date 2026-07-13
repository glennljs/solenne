import { WEB_APP_URL } from "@solenne/constants";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { env, mutation, query } from "./_generated/server";
import { requireHouseholdPlanningWriteAccess } from "./billing";
import { validateEditablePlanningRecordTiming } from "./lib/editable_planning_record";
import {
	requireAssignableOwner,
	requireHouseholdMember,
	requireHouseholdMemberForQuery,
	requireUser,
} from "./lib/helpers";
import {
	type EditableItemArgs,
	normalizeEditableItemPatch,
	resolveCreateItemFields,
} from "./lib/item_fields";
import {
	compareByCalendarAt,
	isCalendarItem,
	listVisibleItems,
	listVisibleItemsByDateRange,
	serializeCalendarItem,
	serializeItem,
} from "./lib/item_read_model";
import {
	applyCreateSeries,
	recurrenceArgValidator,
} from "./lib/item_series_apply";
import { getVisiblePrimaryDateAt } from "./lib/itemVisibility";
import { requireKidInHousehold } from "./lib/kids";
import { computeSnoozeDueAt, getSafeTimezone } from "./lib/localDay";

const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
const editableOptionalUserId = v.union(v.id("users"), v.null());
const editableOptionalKidId = v.union(v.id("kids"), v.null());
const itemType = v.union(
	v.literal("task"),
	v.literal("event"),
	v.literal("deadline"),
	v.literal("payment"),
	v.literal("form"),
	v.literal("pickup"),
	v.literal("bring"),
	v.literal("other"),
);
const editableItemFields = {
	actionability: v.union(v.literal("action"), v.literal("fyi")),
	type: itemType,
	title: v.string(),
	summary: editableOptionalString,
	location: editableOptionalString,
	ownerUserId: v.optional(editableOptionalUserId),
	// Optional and additive: omitting kidId leaves the stored tag unchanged, so
	// app versions that predate kid tags can't clear tags they don't know about.
	kidId: v.optional(editableOptionalKidId),
	dueAt: editableOptionalNumber,
	startAt: editableOptionalNumber,
	endAt: editableOptionalNumber,
	allDay: editableOptionalBoolean,
} as const;

type ItemCreatedVia =
	| "emailExtraction"
	| "nlQuickCreate"
	| "assistant"
	| "manual";

export async function applyCreateItem(
	ctx: MutationCtx,
	args: {
		householdId: Id<"households">;
		actorUserId?: Id<"users">;
		fields: EditableItemArgs;
		allowUnassigned?: boolean;
		origin: Doc<"items">["origin"];
		createdVia?: ItemCreatedVia;
		sourceId?: Id<"sources">;
		messageId?: Id<"messages">;
		evidenceText?: string;
		confidenceScore?: number;
		needsReview?: boolean;
		eventType?: Doc<"itemEvents">["eventType"];
		eventSummary: string;
		eventData?: Record<string, string>;
		now?: number;
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.householdId);
	const fields = await resolveCreateItemFields(
		ctx,
		args.householdId,
		args.fields,
		args.allowUnassigned,
	);
	await requireKidInHousehold(ctx, args.householdId, fields.kidId);
	const patch = normalizeEditableItemPatch(fields);
	if (!patch.title) throw new ConvexError("Title is required");
	validateEditablePlanningRecordTiming(patch);

	const now = args.now ?? Date.now();
	const itemId = await ctx.db.insert("items", {
		householdId: args.householdId,
		sourceId: args.sourceId,
		messageId: args.messageId,
		status: "new",
		...patch,
		visiblePrimaryDateAt: getVisiblePrimaryDateAt({
			status: "new",
			primaryDateAt: patch.primaryDateAt,
			startAt: patch.startAt,
			dueAt: patch.dueAt,
		}),
		origin: args.origin,
		createdVia: args.createdVia,
		changeState: "none",
		needsReview: args.needsReview ?? false,
		evidenceText: args.evidenceText,
		confidenceScore: args.confidenceScore,
		createdAt: now,
		updatedAt: now,
	});

	await ctx.db.insert("itemEvents", {
		householdId: args.householdId,
		itemId,
		messageId: args.messageId,
		eventType: args.eventType ?? "created",
		summary: args.eventSummary,
		data: args.eventData,
		createdAt: now,
		...(args.actorUserId ? { actorUserId: args.actorUserId } : {}),
	});

	return { itemId };
}

export async function applyUpdateItem(
	ctx: MutationCtx,
	args: {
		item: Doc<"items">;
		itemId: Id<"items">;
		actorUserId: Id<"users">;
		fields: EditableItemArgs;
		eventData?: Record<string, string>;
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.item.householdId);
	await requireKidInHousehold(ctx, args.item.householdId, args.fields.kidId);
	const patch = normalizeEditableItemPatch(args.fields);
	if (!patch.title) throw new ConvexError("Title is required");
	validateEditablePlanningRecordTiming(patch);

	const dateChanged =
		args.item.startAt !== patch.startAt ||
		args.item.endAt !== patch.endAt ||
		args.item.dueAt !== patch.dueAt ||
		args.item.allDay !== patch.allDay;
	const now = Date.now();

	await ctx.db.patch(args.itemId, {
		...patch,
		visiblePrimaryDateAt: getVisiblePrimaryDateAt({
			status: args.item.status,
			primaryDateAt: patch.primaryDateAt,
			startAt: patch.startAt,
			dueAt: patch.dueAt,
		}),
		updatedAt: now,
	});

	await ctx.db.insert("itemEvents", {
		householdId: args.item.householdId,
		itemId: args.itemId,
		messageId: args.item.messageId,
		actorUserId: args.actorUserId,
		eventType: dateChanged ? "dueDateChanged" : "edited",
		summary: dateChanged
			? "Updated item timing details"
			: "Edited item details",
		data: args.eventData,
		createdAt: now,
	});

	return { itemId: args.itemId };
}

export async function applyDismiss(
	ctx: MutationCtx,
	args: {
		item: Doc<"items">;
		itemId: Id<"items">;
		actorUserId: Id<"users">;
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.item.householdId);
	if (args.item.status === "dismissed") {
		throw new ConvexError("Item already dismissed");
	}

	const now = Date.now();
	await ctx.db.patch(args.itemId, {
		status: "dismissed",
		visiblePrimaryDateAt: undefined,
		updatedAt: now,
	});

	await ctx.db.insert("itemEvents", {
		householdId: args.item.householdId,
		itemId: args.itemId,
		messageId: args.item.messageId,
		actorUserId: args.actorUserId,
		eventType: "dismissed",
		summary: "Dismissed item",
		createdAt: now,
	});

	return { itemId: args.itemId };
}

export async function applyRestore(
	ctx: MutationCtx,
	args: {
		item: Doc<"items">;
		itemId: Id<"items">;
		actorUserId: Id<"users">;
		status?: "new" | "active";
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.item.householdId);
	if (args.item.status !== "dismissed") {
		throw new ConvexError("Only dismissed items can be restored");
	}

	const status = args.status ?? "new";
	const now = Date.now();
	await ctx.db.patch(args.itemId, {
		status,
		completedAt: undefined,
		visiblePrimaryDateAt: getVisiblePrimaryDateAt({
			status,
			primaryDateAt: args.item.primaryDateAt,
			startAt: args.item.startAt,
			dueAt: args.item.dueAt,
		}),
		updatedAt: now,
	});

	await ctx.db.insert("itemEvents", {
		householdId: args.item.householdId,
		itemId: args.itemId,
		messageId: args.item.messageId,
		actorUserId: args.actorUserId,
		eventType: "reopened",
		summary: "Restored item",
		createdAt: now,
	});

	return { itemId: args.itemId };
}

export async function applySetStatus(
	ctx: MutationCtx,
	args: {
		item: Doc<"items">;
		itemId: Id<"items">;
		actorUserId: Id<"users">;
		status: "new" | "active" | "done";
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.item.householdId);
	if (args.item.status === "dismissed") {
		throw new ConvexError("Cannot change status of a dismissed item");
	}

	if (args.item.status === args.status) {
		return { itemId: args.itemId };
	}

	const now = Date.now();
	const wasDone = args.item.status === "done";
	const becameDone = args.status === "done";

	await ctx.db.patch(args.itemId, {
		status: args.status,
		completedAt: becameDone ? now : wasDone ? undefined : args.item.completedAt,
		visiblePrimaryDateAt: getVisiblePrimaryDateAt({
			status: args.status,
			primaryDateAt: args.item.primaryDateAt,
			startAt: args.item.startAt,
			dueAt: args.item.dueAt,
		}),
		updatedAt: now,
	});

	const eventType = becameDone
		? "completed"
		: wasDone
			? "reopened"
			: "statusChanged";
	const summary = becameDone
		? "Marked done"
		: wasDone
			? "Reopened item"
			: `Status changed to ${args.status}`;

	await ctx.db.insert("itemEvents", {
		householdId: args.item.householdId,
		itemId: args.itemId,
		messageId: args.item.messageId,
		actorUserId: args.actorUserId,
		eventType,
		summary,
		createdAt: now,
	});

	return { itemId: args.itemId };
}

export async function applyAssign(
	ctx: MutationCtx,
	args: {
		item: Doc<"items">;
		itemId: Id<"items">;
		actorUserId: Id<"users">;
		ownerUserId: Id<"users"> | null;
	},
) {
	await requireHouseholdPlanningWriteAccess(ctx, args.item.householdId);
	if (args.item.status === "dismissed") {
		throw new ConvexError("Cannot assign a dismissed item");
	}

	const nextOwner = args.ownerUserId ?? undefined;
	if (args.item.ownerUserId === nextOwner) {
		return { itemId: args.itemId };
	}

	const now = Date.now();
	await ctx.db.patch(args.itemId, {
		ownerUserId: nextOwner,
		updatedAt: now,
	});

	await ctx.db.insert("itemEvents", {
		householdId: args.item.householdId,
		itemId: args.itemId,
		messageId: args.item.messageId,
		actorUserId: args.actorUserId,
		eventType: "assigned",
		summary: nextOwner ? "Assigned owner" : "Cleared owner",
		createdAt: now,
	});
	if (nextOwner) {
		const household = await ctx.db.get(args.item.householdId);
		await ctx.runMutation(internal.notifications.enqueue, {
			type: "assignmentAlert",
			idempotencyKey: `assignment:${args.itemId}:${now}`,
			householdId: args.item.householdId,
			userId: nextOwner,
			actorUserId: args.actorUserId,
			itemId: args.itemId,
			messageId: args.item.messageId,
			metadata: {
				householdName: household?.name,
				itemTitle: args.item.title,
				appUrl: `${env.SITE_URL ?? WEB_APP_URL}/inbox`,
			},
		});
		await ctx.runMutation(internal.notifications.flushEmailQueue, {
			limit: 5,
		});
	}

	return { itemId: args.itemId };
}

export const listByHouseholdAndDateRange = query({
	args: {
		householdId: v.id("households"),
		rangeStart: v.number(),
		rangeEnd: v.number(),
	},
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return [];
		const items = await listVisibleItemsByDateRange(
			ctx,
			args.householdId,
			args.rangeStart,
			args.rangeEnd,
		);

		return items
			.map(serializeCalendarItem)
			.filter(isCalendarItem)
			.sort(compareByCalendarAt);
	},
});

export const listByHousehold = query({
	args: {
		householdId: v.id("households"),
		limit: v.optional(v.number()),
		includeOpenItems: v.optional(v.boolean()),
	},
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return [];
		const limit = args.limit ?? 100;
		const items = await listVisibleItems(ctx, args.householdId, limit, {
			includeOpenItems: args.includeOpenItems === true,
		});
		return items.map(serializeItem);
	},
});

export const searchByTitle = query({
	args: {
		householdId: v.id("households"),
		text: v.string(),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return [];
		const text = args.text.trim();
		if (!text) return [];
		const limit = Math.min(args.limit ?? 25, 50);
		const matches = await ctx.db
			.query("items")
			.withSearchIndex("search_title", (q) =>
				q.search("title", text).eq("householdId", args.householdId),
			)
			.take(limit);
		// The search index only filters on householdId, so drop dismissed
		// items in memory.
		return matches
			.filter((item) => item.status !== "dismissed")
			.map(serializeItem);
	},
});

export const getById = query({
	args: {
		itemId: v.id("items"),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) return null;

		if (!(await requireHouseholdMemberForQuery(ctx, item.householdId)))
			return null;

		const message = item.messageId ? await ctx.db.get(item.messageId) : null;
		return {
			...serializeItem(item),
			message: message
				? {
						_id: message._id,
						subject: message.subject,
						fromName: message.fromName,
						fromAddress: message.fromAddress,
						receivedAt: message.receivedAt,
						snippet: message.snippet,
					}
				: null,
		};
	},
});

export const create = mutation({
	args: {
		householdId: v.id("households"),
		...editableItemFields,
		allowUnassigned: v.optional(v.boolean()),
		// Optional and additive: omitting recurrence (or sending null) keeps the
		// single-item path byte-identical for clients that predate series.
		recurrence: v.optional(v.union(recurrenceArgValidator, v.null())),
	},
	handler: async (ctx, args) => {
		const { householdId, allowUnassigned, recurrence, ...fields } = args;
		await requireHouseholdMember(ctx, householdId);
		const { userId } = await requireUser(ctx);

		if (recurrence) {
			return await applyCreateSeries(ctx, {
				householdId,
				actorUserId: userId,
				fields,
				recurrence,
				allowUnassigned,
				origin: "manual",
				createdVia: "manual",
				eventSummary: "Created manual item",
			});
		}

		return await applyCreateItem(ctx, {
			householdId,
			actorUserId: userId,
			fields,
			allowUnassigned,
			origin: "manual",
			createdVia: "manual",
			eventSummary: "Created manual item",
		});
	},
});

export const createFromAssistant = mutation({
	args: {
		householdId: v.id("households"),
		...editableItemFields,
		confidenceScore: v.optional(editableOptionalNumber),
		requiresReview: v.optional(v.boolean()),
		ambiguousTimingText: v.optional(editableOptionalString),
		evidenceText: v.optional(editableOptionalString),
		allowUnassigned: v.optional(v.boolean()),
		// Optional and additive: omitting recurrence (or sending null) keeps the
		// single-item path byte-identical for clients that predate series.
		recurrence: v.optional(v.union(recurrenceArgValidator, v.null())),
	},
	handler: async (ctx, args) => {
		const {
			householdId,
			confidenceScore,
			requiresReview,
			ambiguousTimingText,
			evidenceText,
			allowUnassigned,
			recurrence,
			...fields
		} = args;
		await requireHouseholdMember(ctx, householdId);
		const { userId } = await requireUser(ctx);
		await requireAssignableOwner(
			ctx,
			householdId,
			fields.ownerUserId ?? undefined,
		);

		if (recurrence) {
			return await applyCreateSeries(ctx, {
				householdId,
				actorUserId: userId,
				fields,
				recurrence,
				allowUnassigned,
				origin: "ai",
				createdVia: "nlQuickCreate",
				eventSummary: "Created from natural language",
				eventData: {
					createdVia: "nlQuickCreate",
					...(requiresReview === true ? { requiresReview: "true" } : {}),
					...(ambiguousTimingText ? { ambiguousTimingText } : {}),
				},
			});
		}

		return await applyCreateItem(ctx, {
			householdId,
			actorUserId: userId,
			fields,
			allowUnassigned,
			origin: "ai",
			createdVia: "nlQuickCreate",
			confidenceScore: confidenceScore ?? undefined,
			evidenceText: evidenceText ?? undefined,
			eventSummary: "Created from natural language",
			eventData: {
				createdVia: "nlQuickCreate",
				...(requiresReview === true ? { requiresReview: "true" } : {}),
				...(ambiguousTimingText ? { ambiguousTimingText } : {}),
			},
		});
	},
});

export const update = mutation({
	args: {
		itemId: v.id("items"),
		...editableItemFields,
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		return await applyUpdateItem(ctx, {
			item,
			itemId: args.itemId,
			actorUserId: userId,
			fields: args,
		});
	},
});

export const dismiss = mutation({
	args: {
		itemId: v.id("items"),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		return await applyDismiss(ctx, {
			item,
			itemId: args.itemId,
			actorUserId: userId,
		});
	},
});

export const restore = mutation({
	args: {
		itemId: v.id("items"),
		status: v.optional(v.union(v.literal("new"), v.literal("active"))),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		return await applyRestore(ctx, {
			item,
			itemId: args.itemId,
			actorUserId: userId,
			status: args.status,
		});
	},
});

export const snooze = mutation({
	args: {
		itemId: v.id("items"),
		preset: v.optional(v.union(v.literal("tomorrow"), v.literal("nextWeek"))),
		// Explicit target used by undo to restore the exact prior due date
		// (null = restore to undated) through the same audited path.
		dueAt: v.optional(v.union(v.number(), v.null())),
		allDay: v.optional(v.union(v.boolean(), v.null())),
	},
	handler: async (ctx, args) => {
		if ((args.preset === undefined) === (args.dueAt === undefined)) {
			throw new ConvexError("Provide either a preset or a due date");
		}

		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		if (item.status === "done" || item.status === "dismissed") {
			throw new ConvexError("Only open items can be snoozed");
		}
		if (item.startAt !== undefined) {
			throw new ConvexError("Events can't be snoozed");
		}

		let newDueAt: number | undefined;
		let newAllDay: boolean | undefined;
		let eventType: Doc<"itemEvents">["eventType"];
		let eventSummary: string;
		if (args.preset !== undefined) {
			const household = await ctx.db.get(item.householdId);
			const timezone = getSafeTimezone(household?.timezone);
			const snoozed = computeSnoozeDueAt({
				preset: args.preset,
				now: Date.now(),
				timezone,
				currentDueAt: item.dueAt,
				currentAllDay: item.allDay,
			});
			newDueAt = snoozed.dueAt;
			newAllDay = snoozed.allDay;
			eventType = "snoozed";
			eventSummary =
				args.preset === "tomorrow"
					? "Snoozed to tomorrow"
					: "Snoozed to next week";
		} else {
			newDueAt = args.dueAt ?? undefined;
			newAllDay = args.allDay ?? undefined;
			eventType = "dueDateChanged";
			eventSummary = "Restored previous due date";
		}

		const now = Date.now();
		await ctx.db.patch(args.itemId, {
			dueAt: newDueAt,
			allDay: newAllDay,
			primaryDateAt: newDueAt,
			visiblePrimaryDateAt: getVisiblePrimaryDateAt({
				status: item.status,
				primaryDateAt: newDueAt,
				startAt: undefined,
				dueAt: newDueAt,
			}),
			updatedAt: now,
		});

		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: args.itemId,
			messageId: item.messageId,
			actorUserId: userId,
			eventType,
			summary: eventSummary,
			data: {
				previousDueAt: item.dueAt === undefined ? "" : String(item.dueAt),
				newDueAt: newDueAt === undefined ? "" : String(newDueAt),
			},
			createdAt: now,
		});

		return {
			itemId: args.itemId,
			snoozedUntil: newDueAt ?? null,
			previousDueAt: item.dueAt ?? null,
			previousAllDay: item.allDay ?? null,
		};
	},
});

const settableStatus = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("done"),
);

export const setStatus = mutation({
	args: {
		itemId: v.id("items"),
		status: settableStatus,
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		return await applySetStatus(ctx, {
			item,
			itemId: args.itemId,
			actorUserId: userId,
			status: args.status,
		});
	},
});

export const setKid = mutation({
	args: {
		itemId: v.id("items"),
		kidId: v.union(v.id("kids"), v.null()),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		await requireHouseholdPlanningWriteAccess(ctx, item.householdId);
		const { userId } = await requireUser(ctx);
		await requireKidInHousehold(ctx, item.householdId, args.kidId);

		const nextKidId = args.kidId ?? undefined;
		if (item.kidId === nextKidId) {
			return { itemId: args.itemId };
		}

		const now = Date.now();
		await ctx.db.patch(args.itemId, {
			kidId: nextKidId,
			updatedAt: now,
		});

		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: args.itemId,
			messageId: item.messageId,
			actorUserId: userId,
			eventType: "edited",
			summary: nextKidId ? "Changed kid tag" : "Removed kid tag",
			data: {
				previousKidId: item.kidId ?? "",
				newKidId: nextKidId ?? "",
			},
			createdAt: now,
		});

		return { itemId: args.itemId };
	},
});

export const assign = mutation({
	args: {
		itemId: v.id("items"),
		ownerUserId: v.union(v.id("users"), v.null()),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		return await applyAssign(ctx, {
			item,
			itemId: args.itemId,
			actorUserId: userId,
			ownerUserId: args.ownerUserId,
		});
	},
});
