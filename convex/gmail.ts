import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { requireHouseholdMember } from "./lib/helpers";

const sourceStatus = v.union(
	v.literal("active"),
	v.literal("paused"),
	v.literal("error"),
);
const accountStatus = v.union(
	v.literal("active"),
	v.literal("paused"),
	v.literal("reauthRequired"),
	v.literal("error"),
);
const ingestionMode = v.union(
	v.literal("inbox"),
	v.literal("label"),
	v.literal("mailbox"),
);
const gmailConnectionView = v.union(
	v.object({
		status: v.literal("disconnected"),
	}),
	v.object({
		status: accountStatus,
		sourceId: v.id("sources"),
		email: v.string(),
		ingestionMode,
		ingestionLabelId: v.optional(v.string()),
		lastSyncedAt: v.optional(v.number()),
		initialBackfillCompletedAt: v.optional(v.number()),
		watchExpirationAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
	}),
);
type GmailConnectionView =
	| {
			status: "disconnected";
	  }
	| {
			status: "active" | "paused" | "error" | "reauthRequired";
			sourceId: Id<"sources">;
			email: string;
			ingestionMode: "inbox" | "label" | "mailbox";
			ingestionLabelId?: string;
			lastSyncedAt?: number;
			initialBackfillCompletedAt?: number;
			watchExpirationAt?: number;
			lastError?: string;
			lastErrorAt?: number;
	  };

export const getAuthorizedHousehold = internalQuery({
	args: { householdId: v.id("households") },
	handler: async (ctx, args) => {
		const membership = await requireHouseholdMember(ctx, args.householdId);
		return {
			householdId: args.householdId,
			userId: membership.userId,
			role: membership.role,
		};
	},
});

export const getCurrentHouseholdConnection = query({
	args: { householdId: v.id("households") },
	returns: gmailConnectionView,
	handler: async (ctx, args): Promise<GmailConnectionView> => {
		await requireHouseholdMember(ctx, args.householdId);

		for await (const source of ctx.db
			.query("sources")
			.withIndex("by_householdId", (q) =>
				q.eq("householdId", args.householdId),
			)) {
			if (source.kind !== "gmail") continue;

			const account = await ctx.db
				.query("gmailAccounts")
				.withIndex("by_sourceId", (q) => q.eq("sourceId", source._id))
				.unique();
			if (!account) continue;

			return {
				status: account.status,
				sourceId: source._id,
				email: account.googleEmail,
				ingestionMode: account.ingestionMode,
				ingestionLabelId: account.ingestionLabelId,
				lastSyncedAt: source.lastSyncedAt,
				initialBackfillCompletedAt: account.initialBackfillCompletedAt,
				watchExpirationAt: account.watchExpirationAt,
				lastError: account.lastError ?? source.lastError,
				lastErrorAt: account.lastErrorAt ?? source.lastErrorAt,
			};
		}

		return { status: "disconnected" };
	},
});

export const getAuthorizedSource = internalQuery({
	args: { sourceId: v.id("sources") },
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		if (!source) throw new ConvexError("Source not found");
		await requireHouseholdMember(ctx, source.householdId);
		return source;
	},
});

export const getSourceById = internalQuery({
	args: { sourceId: v.id("sources") },
	handler: async (ctx, args) => {
		return await ctx.db.get(args.sourceId);
	},
});

export const getGmailSourceByExternalAccountId = internalQuery({
	args: { externalAccountId: v.string() },
	handler: async (ctx, args) => {
		return await ctx.db
			.query("sources")
			.withIndex("by_kind_and_externalAccountId", (q) =>
				q.eq("kind", "gmail").eq("externalAccountId", args.externalAccountId),
			)
			.unique();
	},
});

export const upsertGmailSource = internalMutation({
	args: {
		householdId: v.id("households"),
		createdBy: v.id("users"),
		connectionEmail: v.string(),
		externalAccountId: v.string(),
		ingestionMode,
		ingestionLabelId: v.optional(v.string()),
		watchExpirationAt: v.optional(v.number()),
		status: sourceStatus,
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		nowTs: v.number(),
	},
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("sources")
			.withIndex("by_kind_and_externalAccountId", (q) =>
				q.eq("kind", "gmail").eq("externalAccountId", args.externalAccountId),
			)
			.unique();
		const patch: Partial<Doc<"sources">> = {
			status: args.status,
			label: args.connectionEmail,
			connectionEmail: args.connectionEmail,
			externalAccountId: args.externalAccountId,
			ingestionMode: args.ingestionMode,
			ingestionLabelId: args.ingestionLabelId,
			watchExpirationAt: args.watchExpirationAt,
			lastError: args.lastError,
			lastErrorAt: args.lastErrorAt,
			updatedAt: args.nowTs,
		};
		if (existing) {
			if (existing.householdId !== args.householdId) {
				throw new ConvexError(
					"This Gmail account is already connected to another household",
				);
			}
			await ctx.db.patch(existing._id, patch);
			return existing._id;
		}
		return await ctx.db.insert("sources", {
			householdId: args.householdId,
			createdBy: args.createdBy,
			kind: "gmail",
			status: args.status,
			label: args.connectionEmail,
			connectionEmail: args.connectionEmail,
			externalAccountId: args.externalAccountId,
			ingestionMode: args.ingestionMode,
			ingestionLabelId: args.ingestionLabelId,
			watchExpirationAt: args.watchExpirationAt,
			lastError: args.lastError,
			lastErrorAt: args.lastErrorAt,
			createdAt: args.nowTs,
			updatedAt: args.nowTs,
		});
	},
});

export const patchSourceState = internalMutation({
	args: {
		sourceId: v.id("sources"),
		status: v.optional(sourceStatus),
		lastSyncedAt: v.optional(v.number()),
		watchExpirationAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		nowTs: v.number(),
	},
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		if (!source) throw new ConvexError("Source not found");
		const patch: Partial<Doc<"sources">> = {
			updatedAt: args.nowTs,
		};
		if (args.status !== undefined) patch.status = args.status;
		if (args.lastSyncedAt !== undefined) patch.lastSyncedAt = args.lastSyncedAt;
		if (args.watchExpirationAt !== undefined) {
			patch.watchExpirationAt = args.watchExpirationAt;
		}
		if (args.lastError !== undefined) patch.lastError = args.lastError;
		if (args.lastErrorAt !== undefined) patch.lastErrorAt = args.lastErrorAt;
		await ctx.db.patch(source._id, patch);
		return null;
	},
});

export const upsertMessage = internalMutation({
	args: {
		householdId: v.id("households"),
		sourceId: v.id("sources"),
		subject: v.optional(v.string()),
		fromName: v.optional(v.string()),
		fromAddress: v.optional(v.string()),
		replyToAddress: v.optional(v.string()),
		toAddresses: v.optional(v.array(v.string())),
		ccAddresses: v.optional(v.array(v.string())),
		externalMessageId: v.string(),
		externalThreadId: v.optional(v.string()),
		snippet: v.optional(v.string()),
		normalizedText: v.optional(v.string()),
		normalizedHtml: v.optional(v.string()),
		contentTruncated: v.boolean(),
		hasAttachments: v.boolean(),
		attachmentCount: v.number(),
		sentAt: v.optional(v.number()),
		sentAtOffsetMinutes: v.optional(v.number()),
		receivedAt: v.number(),
		receivedAtOffsetMinutes: v.optional(v.number()),
		processedAt: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("messages")
			.withIndex("by_sourceId_and_externalMessageId", (q) =>
				q
					.eq("sourceId", args.sourceId)
					.eq("externalMessageId", args.externalMessageId),
			)
			.unique();
		const record: Partial<Doc<"messages">> = {
			householdId: args.householdId,
			sourceId: args.sourceId,
			status: "received",
			subject: args.subject,
			fromName: args.fromName,
			fromAddress: args.fromAddress,
			replyToAddress: args.replyToAddress,
			toAddresses: args.toAddresses,
			ccAddresses: args.ccAddresses,
			externalMessageId: args.externalMessageId,
			externalThreadId: args.externalThreadId,
			snippet: args.snippet,
			normalizedText: args.normalizedText,
			normalizedHtml: args.normalizedHtml,
			contentTruncated: args.contentTruncated,
			hasAttachments: args.hasAttachments,
			attachmentCount: args.attachmentCount,
			sentAt: args.sentAt,
			sentAtOffsetMinutes: args.sentAtOffsetMinutes,
			receivedAt: args.receivedAt,
			receivedAtOffsetMinutes: args.receivedAtOffsetMinutes,
			processedAt: args.processedAt,
		};
		if (existing) {
			await ctx.db.patch(existing._id, record);
			return existing._id;
		}
		return await ctx.db.insert("messages", {
			householdId: args.householdId,
			sourceId: args.sourceId,
			status: "received",
			subject: args.subject,
			fromName: args.fromName,
			fromAddress: args.fromAddress,
			replyToAddress: args.replyToAddress,
			toAddresses: args.toAddresses,
			ccAddresses: args.ccAddresses,
			externalMessageId: args.externalMessageId,
			externalThreadId: args.externalThreadId,
			snippet: args.snippet,
			normalizedText: args.normalizedText,
			normalizedHtml: args.normalizedHtml,
			contentTruncated: args.contentTruncated,
			hasAttachments: args.hasAttachments,
			attachmentCount: args.attachmentCount,
			sentAt: args.sentAt,
			sentAtOffsetMinutes: args.sentAtOffsetMinutes,
			receivedAt: args.receivedAt,
			receivedAtOffsetMinutes: args.receivedAtOffsetMinutes,
			processedAt: args.processedAt,
		});
	},
});

export function parseSourceId(sourceId: string): Id<"sources"> {
	return sourceId as Id<"sources">;
}

export function parseHouseholdId(householdId: string): Id<"households"> {
	return householdId as Id<"households">;
}
