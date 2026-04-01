import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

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
const syncRunType = v.union(
	v.literal("initialSync"),
	v.literal("historySync"),
	v.literal("watchRenewal"),
	v.literal("recovery"),
	v.literal("disconnect"),
);
const syncRunStatus = v.union(
	v.literal("running"),
	v.literal("completed"),
	v.literal("failed"),
);

const accountValidator = v.object({
	_id: v.id("gmailAccounts"),
	_creationTime: v.number(),
	sourceId: v.id("sources"),
	householdId: v.id("households"),
	connectedByUserId: v.id("users"),
	googleEmail: v.string(),
	encryptedRefreshToken: v.string(),
	refreshTokenIv: v.string(),
	ingestionMode,
	ingestionLabelId: v.optional(v.string()),
	historyId: v.optional(v.string()),
	watchExpirationAt: v.optional(v.number()),
	status: accountStatus,
	lastNotificationAt: v.optional(v.number()),
	lastSyncAttemptAt: v.optional(v.number()),
	lastSuccessfulSyncAt: v.optional(v.number()),
	initialBackfillCompletedAt: v.optional(v.number()),
	lastError: v.optional(v.string()),
	lastErrorAt: v.optional(v.number()),
	createdAt: v.number(),
	updatedAt: v.number(),
});

const oauthStateValidator = v.object({
	_id: v.id("gmailOAuthStates"),
	_creationTime: v.number(),
	stateHash: v.string(),
	householdId: v.id("households"),
	userId: v.id("users"),
	redirectTo: v.optional(v.string()),
	expiresAt: v.number(),
	createdAt: v.number(),
});

export const getBySourceId = internalQuery({
	args: { sourceId: v.id("sources") },
	returns: v.union(accountValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("gmailAccounts")
			.withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId))
			.unique();
	},
});

export const getByGoogleEmail = internalQuery({
	args: { googleEmail: v.string() },
	returns: v.union(accountValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("gmailAccounts")
			.withIndex("by_googleEmail", (q) => q.eq("googleEmail", args.googleEmail))
			.unique();
	},
});

export const listAccountsByStatus = internalQuery({
	args: { status: accountStatus, limit: v.number() },
	returns: v.array(accountValidator),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("gmailAccounts")
			.withIndex("by_status", (q) => q.eq("status", args.status))
			.take(args.limit);
	},
});

export const listExpiringAccounts = internalQuery({
	args: { beforeTs: v.number(), limit: v.number() },
	returns: v.array(accountValidator),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("gmailAccounts")
			.withIndex("by_status_and_watchExpirationAt", (q) =>
				q.eq("status", "active").lte("watchExpirationAt", args.beforeTs),
			)
			.take(args.limit);
	},
});

export const createOauthState = internalMutation({
	args: {
		stateHash: v.string(),
		householdId: v.id("households"),
		userId: v.id("users"),
		redirectTo: v.optional(v.string()),
		expiresAt: v.number(),
		createdAt: v.number(),
	},
	returns: v.id("gmailOAuthStates"),
	handler: async (ctx, args) => {
		return await ctx.db.insert("gmailOAuthStates", args);
	},
});

export const consumeOauthState = internalMutation({
	args: { stateHash: v.string(), nowTs: v.number() },
	returns: v.union(oauthStateValidator, v.null()),
	handler: async (ctx, args) => {
		const match = await ctx.db
			.query("gmailOAuthStates")
			.withIndex("by_stateHash", (q) => q.eq("stateHash", args.stateHash))
			.unique();
		if (!match) return null;
		await ctx.db.delete(match._id);
		if (match.expiresAt < args.nowTs) return null;
		return match;
	},
});

export const upsertAccount = internalMutation({
	args: {
		sourceId: v.id("sources"),
		householdId: v.id("households"),
		connectedByUserId: v.id("users"),
		googleEmail: v.string(),
		encryptedRefreshToken: v.string(),
		refreshTokenIv: v.string(),
		ingestionMode,
		ingestionLabelId: v.optional(v.string()),
		historyId: v.optional(v.string()),
		watchExpirationAt: v.optional(v.number()),
		status: accountStatus,
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		initialBackfillCompletedAt: v.optional(v.number()),
		lastSuccessfulSyncAt: v.optional(v.number()),
		lastSyncAttemptAt: v.optional(v.number()),
		lastNotificationAt: v.optional(v.number()),
		nowTs: v.number(),
	},
	returns: v.id("gmailAccounts"),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("gmailAccounts")
			.withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId))
			.unique();
		const record = {
			sourceId: args.sourceId,
			householdId: args.householdId,
			connectedByUserId: args.connectedByUserId,
			googleEmail: args.googleEmail,
			encryptedRefreshToken: args.encryptedRefreshToken,
			refreshTokenIv: args.refreshTokenIv,
			ingestionMode: args.ingestionMode,
			ingestionLabelId: args.ingestionLabelId,
			historyId: args.historyId,
			watchExpirationAt: args.watchExpirationAt,
			status: args.status,
			lastNotificationAt: args.lastNotificationAt,
			lastSyncAttemptAt: args.lastSyncAttemptAt,
			lastSuccessfulSyncAt: args.lastSuccessfulSyncAt,
			initialBackfillCompletedAt: args.initialBackfillCompletedAt,
			lastError: args.lastError,
			lastErrorAt: args.lastErrorAt,
			updatedAt: args.nowTs,
		};
		if (existing) {
			await ctx.db.patch(existing._id, record);
			return existing._id;
		}
		return await ctx.db.insert("gmailAccounts", {
			...record,
			createdAt: args.nowTs,
		});
	},
});

export const patchAccount = internalMutation({
	args: {
		sourceId: v.id("sources"),
		status: v.optional(accountStatus),
		googleEmail: v.optional(v.string()),
		encryptedRefreshToken: v.optional(v.string()),
		refreshTokenIv: v.optional(v.string()),
		ingestionMode: v.optional(ingestionMode),
		ingestionLabelId: v.optional(v.string()),
		historyId: v.optional(v.string()),
		watchExpirationAt: v.optional(v.number()),
		lastNotificationAt: v.optional(v.number()),
		lastSyncAttemptAt: v.optional(v.number()),
		lastSuccessfulSyncAt: v.optional(v.number()),
		initialBackfillCompletedAt: v.optional(v.number()),
		lastError: v.optional(v.string()),
		lastErrorAt: v.optional(v.number()),
		nowTs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("gmailAccounts")
			.withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId))
			.unique();
		if (!existing) return null;
		const patch: Record<string, string | number> = {
			updatedAt: args.nowTs,
		};
		for (const [key, value] of Object.entries(args)) {
			if (key === "sourceId" || key === "nowTs" || value === undefined)
				continue;
			if (typeof value === "string" || typeof value === "number") {
				patch[key] = value;
			}
		}
		await ctx.db.patch(existing._id, patch);
		return null;
	},
});

export const removeAccount = internalMutation({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("gmailAccounts")
			.withIndex("by_sourceId", (q) => q.eq("sourceId", args.sourceId))
			.unique();
		if (existing) {
			await ctx.db.delete(existing._id);
		}
		return null;
	},
});

export const recordNotificationReceipt = internalMutation({
	args: {
		deliveryId: v.string(),
		sourceId: v.id("sources"),
		historyId: v.string(),
		receivedAt: v.number(),
	},
	returns: v.boolean(),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("gmailNotificationReceipts")
			.withIndex("by_deliveryId", (q) => q.eq("deliveryId", args.deliveryId))
			.unique();
		if (existing) return false;
		await ctx.db.insert("gmailNotificationReceipts", args);
		return true;
	},
});

export const startSyncRun = internalMutation({
	args: {
		sourceId: v.id("sources"),
		runType: syncRunType,
		trigger: v.string(),
		startedAt: v.number(),
	},
	returns: v.id("gmailSyncRuns"),
	handler: async (ctx, args) => {
		return await ctx.db.insert("gmailSyncRuns", {
			...args,
			status: "running",
		});
	},
});

export const finishSyncRun = internalMutation({
	args: {
		runId: v.id("gmailSyncRuns"),
		status: syncRunStatus,
		finishedAt: v.number(),
		errorMessage: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.patch(args.runId, {
			status: args.status,
			finishedAt: args.finishedAt,
			errorMessage: args.errorMessage,
		});
		return null;
	},
});
