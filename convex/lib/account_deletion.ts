import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const DELETE_BATCH_SIZE = 128;

async function deleteBatched<T>(
	loadBatch: () => Promise<T[]>,
	deleteDoc: (doc: T) => Promise<void>,
) {
	while (true) {
		const batch = await loadBatch();
		if (batch.length === 0) {
			return;
		}
		for (const doc of batch) {
			await deleteDoc(doc);
		}
	}
}

async function deleteUserNotificationPrefs(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("notificationPrefs")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (preference) => {
			await ctx.db.delete(preference._id);
		},
	);
}

async function deleteUserOauthStates(ctx: MutationCtx, userId: Id<"users">) {
	await deleteBatched(
		() =>
			ctx.db
				.query("gmailOAuthStates")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (oauthState) => {
			await ctx.db.delete(oauthState._id);
		},
	);
}

async function deleteAuthVerificationCodesForAccount(
	ctx: MutationCtx,
	accountId: Id<"authAccounts">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("authVerificationCodes")
				.withIndex("accountId", (q) => q.eq("accountId", accountId))
				.take(DELETE_BATCH_SIZE),
		async (verificationCode) => {
			await ctx.db.delete(verificationCode._id);
		},
	);
}

async function deleteAuthRefreshTokensForSession(
	ctx: MutationCtx,
	sessionId: Id<"authSessions">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("authRefreshTokens")
				.withIndex("sessionId", (q) => q.eq("sessionId", sessionId))
				.take(DELETE_BATCH_SIZE),
		async (refreshToken) => {
			await ctx.db.delete(refreshToken._id);
		},
	);
}

async function deleteAuthSessionsForUser(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("authSessions")
				.withIndex("userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (session) => {
			await deleteAuthRefreshTokensForSession(ctx, session._id);
			await ctx.db.delete(session._id);
		},
	);
}

async function deleteAuthAccountsForUser(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("authAccounts")
				.withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (account) => {
			await deleteAuthVerificationCodesForAccount(ctx, account._id);
			await ctx.db.delete(account._id);
		},
	);
}

export async function deleteAuthStateForUser(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	await deleteAuthAccountsForUser(ctx, userId);
	await deleteAuthSessionsForUser(ctx, userId);
}

async function deleteHouseholdOauthStates(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("gmailOAuthStates")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (oauthState) => {
			await ctx.db.delete(oauthState._id);
		},
	);
}

async function deleteHouseholdNotificationPrefs(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("notificationPrefs")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (preference) => {
			await ctx.db.delete(preference._id);
		},
	);
}

async function deleteHouseholdInvites(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("invites")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (invite) => {
			await ctx.db.delete(invite._id);
		},
	);
}

async function deleteHouseholdItemEvents(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("itemEvents")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
		},
	);
}

async function deleteHouseholdItems(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("items")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (item) => {
			await ctx.db.delete(item._id);
		},
	);
}

async function deleteHouseholdExtractionFlags(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("extractionFlags")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (flag) => {
			await ctx.db.delete(flag._id);
		},
	);
}

async function deleteHouseholdExtractionCandidates(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	for (const status of ["pendingReview", "promoted", "dismissed"] as const) {
		await deleteBatched(
			() =>
				ctx.db
					.query("extractionCandidates")
					.withIndex("by_householdId_and_status", (q) =>
						q.eq("householdId", householdId).eq("status", status),
					)
					.take(DELETE_BATCH_SIZE),
			async (candidate) => {
				await ctx.db.delete(candidate._id);
			},
		);
	}
}

async function deleteHouseholdExtractionRuns(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (run) => {
			await ctx.db.delete(run._id);
		},
	);
}

async function deleteHouseholdMessages(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("messages")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (message) => {
			await ctx.db.delete(message._id);
		},
	);
}

async function deleteSourceState(ctx: MutationCtx, sourceId: Id<"sources">) {
	const gmailAccount = await ctx.db
		.query("gmailAccounts")
		.withIndex("by_sourceId", (q) => q.eq("sourceId", sourceId))
		.unique();
	if (gmailAccount) {
		await ctx.db.delete(gmailAccount._id);
	}

	await deleteBatched(
		() =>
			ctx.db
				.query("gmailNotificationReceipts")
				.withIndex("by_sourceId", (q) => q.eq("sourceId", sourceId))
				.take(DELETE_BATCH_SIZE),
		async (receipt) => {
			await ctx.db.delete(receipt._id);
		},
	);

	await deleteBatched(
		() =>
			ctx.db
				.query("gmailSyncRuns")
				.withIndex("by_sourceId", (q) => q.eq("sourceId", sourceId))
				.take(DELETE_BATCH_SIZE),
		async (run) => {
			await ctx.db.delete(run._id);
		},
	);
}

async function deleteHouseholdSources(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("sources")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (source) => {
			await deleteSourceState(ctx, source._id);
			await ctx.db.delete(source._id);
		},
	);
}

async function deleteHouseholdMembers(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteBatched(
		() =>
			ctx.db
				.query("householdMembers")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (membership) => {
			await ctx.db.delete(membership._id);
		},
	);
}

export async function deleteAccountStateForUser(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	await deleteAuthStateForUser(ctx, userId);
	await deleteUserNotificationPrefs(ctx, userId);
	await deleteUserOauthStates(ctx, userId);
}

export async function deleteHouseholdCascade(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	await deleteHouseholdOauthStates(ctx, householdId);
	await deleteHouseholdNotificationPrefs(ctx, householdId);
	await deleteHouseholdInvites(ctx, householdId);
	await deleteHouseholdItemEvents(ctx, householdId);
	await deleteHouseholdItems(ctx, householdId);
	await deleteHouseholdExtractionFlags(ctx, householdId);
	await deleteHouseholdExtractionCandidates(ctx, householdId);
	await deleteHouseholdExtractionRuns(ctx, householdId);
	await deleteHouseholdMessages(ctx, householdId);
	await deleteHouseholdSources(ctx, householdId);
	await deleteHouseholdMembers(ctx, householdId);
	await ctx.db.delete(householdId);
}
