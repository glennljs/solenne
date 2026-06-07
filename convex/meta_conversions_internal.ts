import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";

const COMPLETE_REGISTRATION = "CompleteRegistration";
const SEND_LOCK_TIMEOUT_MS = 2 * 60 * 1000;

type SendReason =
	| "not_authenticated"
	| "event_not_found"
	| "already_sent"
	| "not_event_owner"
	| "missing_env"
	| "request_failed"
	| "send_in_progress";

const sendReason = v.union(
	v.literal("not_authenticated"),
	v.literal("event_not_found"),
	v.literal("already_sent"),
	v.literal("not_event_owner"),
	v.literal("missing_env"),
	v.literal("request_failed"),
	v.literal("send_in_progress"),
);

function sendPrepared(args: {
	email?: string;
	eventId: string;
	eventTimeMs: number;
	userId: Id<"users">;
}) {
	return {
		send: true as const,
		eventId: args.eventId,
		eventName: COMPLETE_REGISTRATION as typeof COMPLETE_REGISTRATION,
		eventTimeMs: args.eventTimeMs,
		userId: args.userId,
		email: args.email,
	};
}

function sendSkipped(reason: SendReason) {
	return { send: false as const, reason };
}

export const prepareCompleteRegistrationSend = internalMutation({
	args: {
		userId: v.id("users"),
		eventId: v.string(),
	},
	returns: v.union(
		v.object({
			send: v.literal(true),
			eventId: v.string(),
			eventName: v.literal(COMPLETE_REGISTRATION),
			eventTimeMs: v.number(),
			userId: v.id("users"),
			email: v.optional(v.string()),
		}),
		v.object({
			send: v.literal(false),
			reason: sendReason,
		}),
	),
	handler: async (ctx, args) => {
		const event = await ctx.db
			.query("metaConversionEvents")
			.withIndex("by_eventId", (query) => query.eq("eventId", args.eventId))
			.unique();
		if (!event) return sendSkipped("event_not_found");
		if (event.userId !== args.userId) {
			return sendSkipped("not_event_owner");
		}
		if (event.status === "sent") {
			return sendSkipped("already_sent");
		}
		if (
			event.status === "sending" &&
			Date.now() - event.updatedAt < SEND_LOCK_TIMEOUT_MS
		) {
			return sendSkipped("send_in_progress");
		}

		const user = await ctx.db.get(args.userId);
		if (!user) return sendSkipped("event_not_found");

		await ctx.db.patch(event._id, {
			status: "sending",
			attempts: event.attempts + 1,
			updatedAt: Date.now(),
		});

		return sendPrepared({
			eventId: event.eventId,
			eventTimeMs: event.createdAt,
			userId: args.userId,
			email: user.email,
		});
	},
});

export const markCompleteRegistrationSent = internalMutation({
	args: {
		userId: v.id("users"),
		eventId: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const event = await ctx.db
			.query("metaConversionEvents")
			.withIndex("by_eventId", (query) => query.eq("eventId", args.eventId))
			.unique();
		if (!event || event.userId !== args.userId || event.status === "sent") {
			return null;
		}
		const now = Date.now();
		await ctx.db.patch(event._id, {
			status: "sent",
			sentAt: now,
			updatedAt: now,
			lastError: undefined,
		});
		return null;
	},
});

export const markCompleteRegistrationFailed = internalMutation({
	args: {
		userId: v.id("users"),
		eventId: v.string(),
		error: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const event = await ctx.db
			.query("metaConversionEvents")
			.withIndex("by_eventId", (query) => query.eq("eventId", args.eventId))
			.unique();
		if (!event || event.userId !== args.userId || event.status === "sent") {
			return null;
		}
		const now = Date.now();
		await ctx.db.patch(event._id, {
			status: "failed",
			failedAt: now,
			updatedAt: now,
			lastError: args.error.slice(0, 500),
		});
		return null;
	},
});
