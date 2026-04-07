import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const DELETE_BATCH_SIZE = 128;

async function deleteSingleBatch<T>(
	loadBatch: () => Promise<T[]>,
	deleteDoc: (doc: T) => Promise<void>,
) {
	const batch = await loadBatch();
	if (batch.length === 0) {
		return false;
	}
	for (const doc of batch) {
		await deleteDoc(doc);
	}
	return true;
}

export async function isSoleActiveHouseholdOwner(
	ctx: MutationCtx,
	householdId: Id<"households">,
	userId: Id<"users">,
) {
	const activeOwners = [];
	for await (const member of ctx.db
		.query("householdMembers")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))) {
		if (member.role === "owner" && member.status === "active") {
			activeOwners.push(member);
			if (activeOwners.length > 1) {
				return false;
			}
		}
	}

	return activeOwners.length === 1 && activeOwners[0].userId === userId;
}

export async function deleteUserNotificationPrefsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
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

export async function deleteUserOauthStatesBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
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

async function deleteAuthVerificationCodesBatchForAccount(
	ctx: MutationCtx,
	accountId: Id<"authAccounts">,
) {
	return await deleteSingleBatch(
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

async function deleteAuthRefreshTokensBatchForSession(
	ctx: MutationCtx,
	sessionId: Id<"authSessions">,
) {
	return await deleteSingleBatch(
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

export async function deleteFirstAuthSessionBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	const [session] = await ctx.db
		.query("authSessions")
		.withIndex("userId", (q) => q.eq("userId", userId))
		.take(1);
	if (!session) {
		return false;
	}

	const deletedRefreshTokens = await deleteAuthRefreshTokensBatchForSession(
		ctx,
		session._id,
	);
	if (deletedRefreshTokens) {
		return true;
	}

	await ctx.db.delete(session._id);
	return true;
}

export async function deleteFirstAuthAccountBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	const [account] = await ctx.db
		.query("authAccounts")
		.withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
		.take(1);
	if (!account) {
		return false;
	}

	const deletedVerificationCodes =
		await deleteAuthVerificationCodesBatchForAccount(ctx, account._id);
	if (deletedVerificationCodes) {
		return true;
	}

	await ctx.db.delete(account._id);
	return true;
}

export async function deleteHouseholdOauthStatesBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdNotificationPrefsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdInvitesBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdItemEventsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdItemsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdExtractionFlagsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdExtractionCandidatesBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
	status: "pendingReview" | "promoted" | "dismissed",
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdExtractionRunsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteHouseholdMessagesBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteFirstSourceBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	const [source] = await ctx.db
		.query("sources")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(1);
	if (!source) {
		return false;
	}

	const gmailAccount = await ctx.db
		.query("gmailAccounts")
		.withIndex("by_sourceId", (q) => q.eq("sourceId", source._id))
		.unique();
	if (gmailAccount) {
		await ctx.db.delete(gmailAccount._id);
		return true;
	}

	const deletedReceipts = await deleteSingleBatch(
		() =>
			ctx.db
				.query("gmailNotificationReceipts")
				.withIndex("by_sourceId", (q) => q.eq("sourceId", source._id))
				.take(DELETE_BATCH_SIZE),
		async (receipt) => {
			await ctx.db.delete(receipt._id);
		},
	);
	if (deletedReceipts) {
		return true;
	}

	const deletedRuns = await deleteSingleBatch(
		() =>
			ctx.db
				.query("gmailSyncRuns")
				.withIndex("by_sourceId", (q) => q.eq("sourceId", source._id))
				.take(DELETE_BATCH_SIZE),
		async (run) => {
			await ctx.db.delete(run._id);
		},
	);
	if (deletedRuns) {
		return true;
	}

	await ctx.db.delete(source._id);
	return true;
}

export async function deleteHouseholdMembersBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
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

export async function deleteUserRecord(ctx: MutationCtx, userId: Id<"users">) {
	const user = await ctx.db.get(userId);
	if (!user) {
		return false;
	}

	await ctx.db.delete(userId);
	return true;
}

export async function deleteHouseholdRecord(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	const household = await ctx.db.get(householdId);
	if (!household) {
		return false;
	}

	await ctx.db.delete(householdId);
	return true;
}
