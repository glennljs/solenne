import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { normalizeActionability } from "./lib/actionability";
import {
	normalizeEditablePlanningRecordFields,
	validateEditablePlanningRecordTiming,
} from "./lib/editable_planning_record";
import { requireHouseholdMember, requireUser } from "./lib/helpers";
import { getPrimaryDateAt } from "./lib/itemDates";
import {
	getVisiblePrimaryDateAt,
	UNDATED_VISIBLE_PRIMARY_DATE_AT,
} from "./lib/itemVisibility";

const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
const editableOptionalUserId = v.union(v.id("users"), v.null());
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
	dueAt: editableOptionalNumber,
	startAt: editableOptionalNumber,
	endAt: editableOptionalNumber,
	allDay: editableOptionalBoolean,
} as const;

const serializeItem = (item: Doc<"items">) => ({
	...item,
	actionability: normalizeActionability(item.actionability),
	primaryDateAt: getPrimaryDateAt(item),
});

const compareByCalendarAt = (
	a: Doc<"items"> & { calendarAt: number },
	b: Doc<"items"> & { calendarAt: number },
) => a.calendarAt - b.calendarAt || a.createdAt - b.createdAt;

function normalizeEditableItemPatch(args: {
	actionability: "action" | "fyi";
	type: Doc<"items">["type"];
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
}) {
	const normalized = normalizeEditablePlanningRecordFields(args);
	return {
		actionability: normalizeActionability(args.actionability),
		type: args.type,
		ownerUserId:
			args.ownerUserId === undefined
				? undefined
				: (args.ownerUserId ?? undefined),
		...normalized,
		primaryDateAt: normalized.startAt ?? normalized.dueAt,
	};
}

const MAX_CALENDAR_ITEMS = 1_000;

async function listVisibleItemsByDateRange(
	ctx: QueryCtx,
	householdId: Id<"households">,
	rangeStart: number,
	rangeEnd: number,
) {
	const boundedRangeEnd = Math.min(
		rangeEnd,
		UNDATED_VISIBLE_PRIMARY_DATE_AT - 1,
	);
	if (boundedRangeEnd < rangeStart) {
		return [];
	}

	return await ctx.db
		.query("items")
		.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
			q
				.eq("householdId", householdId)
				.gte("visiblePrimaryDateAt", rangeStart)
				.lte("visiblePrimaryDateAt", boundedRangeEnd),
		)
		.take(MAX_CALENDAR_ITEMS);
}

async function listVisibleItems(
	ctx: QueryCtx,
	householdId: Id<"households">,
	limit: number,
) {
	return await ctx.db
		.query("items")
		.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
			q.eq("householdId", householdId).gte("visiblePrimaryDateAt", 0),
		)
		.take(limit);
}

function serializeCalendarItem(item: Doc<"items">) {
	const calendarAt = getPrimaryDateAt(item);
	if (calendarAt === undefined) {
		return null;
	}

	return {
		...serializeItem(item),
		calendarAt,
		calendarTimeKind:
			item.startAt === calendarAt ? ("start" as const) : ("due" as const),
	};
}

function isCalendarItem(
	item: ReturnType<typeof serializeCalendarItem>,
): item is NonNullable<ReturnType<typeof serializeCalendarItem>> {
	return item !== null;
}

export const listByHouseholdAndDateRange = query({
	args: {
		householdId: v.id("households"),
		rangeStart: v.number(),
		rangeEnd: v.number(),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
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
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const limit = args.limit ?? 100;
		const items = await listVisibleItems(ctx, args.householdId, limit);
		return items.map(serializeItem);
	},
});

export const getById = query({
	args: {
		itemId: v.id("items"),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) return null;

		await requireHouseholdMember(ctx, item.householdId);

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
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const { userId } = await requireUser(ctx);

		const patch = normalizeEditableItemPatch(args);
		if (!patch.title) throw new ConvexError("Title is required");
		validateEditablePlanningRecordTiming(patch);

		const now = Date.now();
		const itemId = await ctx.db.insert("items", {
			householdId: args.householdId,
			status: "new",
			...patch,
			visiblePrimaryDateAt: getVisiblePrimaryDateAt({
				status: "new",
				primaryDateAt: patch.primaryDateAt,
				startAt: patch.startAt,
				dueAt: patch.dueAt,
			}),
			origin: "manual",
			changeState: "none",
			needsReview: false,
			createdAt: now,
			updatedAt: now,
		});

		await ctx.db.insert("itemEvents", {
			householdId: args.householdId,
			itemId,
			actorUserId: userId,
			eventType: "created",
			summary: "Created manual item",
			createdAt: now,
		});

		return { itemId };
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

		const patch = normalizeEditableItemPatch(args);
		if (!patch.title) throw new ConvexError("Title is required");
		validateEditablePlanningRecordTiming(patch);

		const dateChanged =
			item.startAt !== patch.startAt ||
			item.endAt !== patch.endAt ||
			item.dueAt !== patch.dueAt ||
			item.allDay !== patch.allDay;
		const now = Date.now();

		await ctx.db.patch(args.itemId, {
			...patch,
			visiblePrimaryDateAt: getVisiblePrimaryDateAt({
				status: item.status,
				primaryDateAt: patch.primaryDateAt,
				startAt: patch.startAt,
				dueAt: patch.dueAt,
			}),
			updatedAt: now,
		});

		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: args.itemId,
			messageId: item.messageId,
			actorUserId: userId,
			eventType: dateChanged ? "dueDateChanged" : "edited",
			summary: dateChanged
				? "Updated item timing details"
				: "Edited item details",
			createdAt: now,
		});

		return { itemId: args.itemId };
	},
});

export const dismiss = mutation({
	args: {
		itemId: v.id("items"),
	},
	handler: async (ctx, args) => {
		const item = await ctx.db.get(args.itemId);
		if (!item) throw new ConvexError("Item not found");
		if (item.status === "dismissed") {
			throw new ConvexError("Item already dismissed");
		}

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);
		const now = Date.now();

		await ctx.db.patch(args.itemId, {
			status: "dismissed",
			visiblePrimaryDateAt: undefined,
			updatedAt: now,
		});

		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: args.itemId,
			messageId: item.messageId,
			actorUserId: userId,
			eventType: "dismissed",
			summary: "Dismissed item",
			createdAt: now,
		});

		return { itemId: args.itemId };
	},
});

const settableStatus = v.union(
	v.literal("new"),
	v.literal("active"),
	v.literal("waiting"),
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
		if (item.status === "dismissed") {
			throw new ConvexError("Cannot change status of a dismissed item");
		}

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);
		const nextStatus = args.status === "waiting" ? "active" : args.status;

		if (item.status === nextStatus) {
			return { itemId: args.itemId };
		}

		const now = Date.now();
		const wasDone = item.status === "done";
		const becameDone = nextStatus === "done";

		await ctx.db.patch(args.itemId, {
			status: nextStatus,
			completedAt: becameDone ? now : wasDone ? undefined : item.completedAt,
			visiblePrimaryDateAt: getVisiblePrimaryDateAt({
				status: nextStatus,
				primaryDateAt: item.primaryDateAt,
				startAt: item.startAt,
				dueAt: item.dueAt,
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
				: `Status changed to ${nextStatus}`;

		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: args.itemId,
			messageId: item.messageId,
			actorUserId: userId,
			eventType,
			summary,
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
		if (item.status === "dismissed") {
			throw new ConvexError("Cannot assign a dismissed item");
		}

		await requireHouseholdMember(ctx, item.householdId);
		const { userId } = await requireUser(ctx);

		const nextOwner = args.ownerUserId ?? undefined;
		if (item.ownerUserId === nextOwner) {
			return { itemId: args.itemId };
		}

		const now = Date.now();
		await ctx.db.patch(args.itemId, {
			ownerUserId: nextOwner,
			updatedAt: now,
		});

		await ctx.db.insert("itemEvents", {
			householdId: item.householdId,
			itemId: args.itemId,
			messageId: item.messageId,
			actorUserId: userId,
			eventType: "assigned",
			summary: nextOwner ? "Assigned owner" : "Cleared owner",
			createdAt: now,
		});
		if (nextOwner) {
			const household = await ctx.db.get(item.householdId);
			await ctx.runMutation(internal.notifications.enqueue, {
				type: "assignmentAlert",
				idempotencyKey: `assignment:${args.itemId}:${now}`,
				householdId: item.householdId,
				userId: nextOwner,
				actorUserId: userId,
				itemId: args.itemId,
				messageId: item.messageId,
				metadata: {
					householdName: household?.name,
					itemTitle: item.title,
					appUrl: `${process.env.SITE_URL ?? "https://app.solenne.life"}/inbox`,
				},
			});
			await ctx.runMutation(internal.notifications.flushEmailQueue, {
				limit: 5,
			});
		}

		return { itemId: args.itemId };
	},
});
