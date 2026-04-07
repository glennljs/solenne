import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { normalizeActionability } from "./lib/actionability";
import { requireHouseholdMember, requireUser } from "./lib/helpers";
import { getPrimaryDateAt } from "./lib/itemDates";

const VISIBLE_ITEM_STATUSES = ["new", "active", "waiting", "done"] as const;
const editableOptionalString = v.union(v.string(), v.null());
const editableOptionalNumber = v.union(v.number(), v.null());
const editableOptionalBoolean = v.union(v.boolean(), v.null());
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

const compareByPrimaryDate = (a: Doc<"items">, b: Doc<"items">) =>
	(getPrimaryDateAt(a) ?? Number.POSITIVE_INFINITY) -
		(getPrimaryDateAt(b) ?? Number.POSITIVE_INFINITY) ||
	a.createdAt - b.createdAt;

function normalizeOptionalString(value: string | null | undefined) {
	if (value === null || value === undefined) return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeEditableItemPatch(args: {
	actionability: "action" | "fyi";
	type: Doc<"items">["type"];
	title: string;
	summary: string | null;
	location: string | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
}) {
	const startAt = args.startAt ?? undefined;
	const dueAt = args.dueAt ?? undefined;
	return {
		actionability: normalizeActionability(args.actionability),
		type: args.type,
		title: args.title.trim(),
		summary: normalizeOptionalString(args.summary),
		location: normalizeOptionalString(args.location),
		dueAt,
		startAt,
		endAt: args.endAt ?? undefined,
		allDay: args.allDay ?? undefined,
		primaryDateAt: startAt ?? dueAt,
	};
}

function validateItemTiming(patch: {
	startAt?: number;
	endAt?: number;
}) {
	if (patch.endAt !== undefined && patch.startAt === undefined) {
		throw new ConvexError("End time requires a start time");
	}
	if (
		patch.startAt !== undefined &&
		patch.endAt !== undefined &&
		patch.endAt < patch.startAt
	) {
		throw new ConvexError("End time must be after the start time");
	}
}

async function listItemsByStatuses(
	ctx: QueryCtx,
	householdId: Id<"households">,
) {
	const results = await Promise.all(
		VISIBLE_ITEM_STATUSES.map((status) =>
			ctx.db
				.query("items")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId).eq("status", status),
				)
				.take(200),
		),
	);
	return results.flat();
}

async function listDateRangeItemsByStatuses(
	ctx: QueryCtx,
	householdId: Id<"households">,
	rangeStart: number,
	rangeEnd: number,
) {
	const [dueResults, startResults] = await Promise.all([
		Promise.all(
			VISIBLE_ITEM_STATUSES.map((status) =>
				ctx.db
					.query("items")
					.withIndex("by_householdId_and_status_and_dueAt", (q) =>
						q
							.eq("householdId", householdId)
							.eq("status", status)
							.gte("dueAt", rangeStart)
							.lte("dueAt", rangeEnd),
					)
					.take(500),
			),
		),
		Promise.all(
			VISIBLE_ITEM_STATUSES.map((status) =>
				ctx.db
					.query("items")
					.withIndex("by_householdId_and_status_and_startAt", (q) =>
						q
							.eq("householdId", householdId)
							.eq("status", status)
							.gte("startAt", rangeStart)
							.lte("startAt", rangeEnd),
					)
					.take(500),
			),
		),
	]);
	return { dueItems: dueResults.flat(), startItems: startResults.flat() };
}

export const listByHouseholdAndDateRange = query({
	args: {
		householdId: v.id("households"),
		rangeStart: v.number(),
		rangeEnd: v.number(),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const { dueItems, startItems } = await listDateRangeItemsByStatuses(
			ctx,
			args.householdId,
			args.rangeStart,
			args.rangeEnd,
		);

		const itemsById = new Map<
			Doc<"items">["_id"],
			Doc<"items"> & { calendarAt: number; calendarTimeKind: "start" | "due" }
		>();
		for (const item of dueItems) {
			if (item.dueAt === undefined) continue;
			itemsById.set(item._id, {
				...item,
				calendarAt: item.dueAt,
				calendarTimeKind: "due",
			});
		}
		for (const item of startItems) {
			if (item.startAt === undefined) continue;
			itemsById.set(item._id, {
				...item,
				calendarAt: item.startAt,
				calendarTimeKind: "start",
			});
		}

		return [...itemsById.values()]
			.sort(compareByCalendarAt)
			.map((item) => ({
				...serializeItem(item),
				calendarAt: item.calendarAt,
				calendarTimeKind: item.calendarTimeKind,
			}));
	},
});

export const listByHousehold = query({
	args: {
		householdId: v.id("households"),
		limit: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const items = await listItemsByStatuses(ctx, args.householdId);
		return items
			.sort(compareByPrimaryDate)
			.map(serializeItem)
			.slice(0, args.limit ?? 100);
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
		validateItemTiming(patch);

		const now = Date.now();
		const itemId = await ctx.db.insert("items", {
			householdId: args.householdId,
			status: "new",
			...patch,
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
		validateItemTiming(patch);

		const dateChanged =
			item.startAt !== patch.startAt ||
			item.endAt !== patch.endAt ||
			item.dueAt !== patch.dueAt ||
			item.allDay !== patch.allDay;
		const now = Date.now();

		await ctx.db.patch(args.itemId, {
			...patch,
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
