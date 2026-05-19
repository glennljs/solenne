import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const DELETE_BATCH_SIZE = 128;

export const deleteAccountSteps = [
	"memberships",
	"authAccounts",
	"authSessions",
	"userPushDevices",
	"userNotificationDeliveries",
	"userNotificationEvents",
	"userNotificationPrefs",
	"deleteUser",
] as const;
export type DeleteAccountStep = (typeof deleteAccountSteps)[number];

export const deleteHouseholdSteps = [
	"householdNotificationEvents",
	"householdInboundEmailSkips",
	"householdNotificationPrefs",
	"householdInvites",
	"householdItemEvents",
	"householdItems",
	"householdExtractionFlags",
	"householdPendingReviewCandidates",
	"householdPromotedCandidates",
	"householdDismissedCandidates",
	"householdExtractionRuns",
	"householdMessages",
	"householdSources",
	"householdMembers",
	"householdRecord",
] as const;
export type DeleteHouseholdStep = (typeof deleteHouseholdSteps)[number];

type DeletionStepOutcome = "repeat" | "advance";

type DeletionPlanStep<TStep extends string, TScope> = {
	step: TStep;
	nextStep?: TStep;
	run: (ctx: MutationCtx, scope: TScope) => Promise<DeletionStepOutcome>;
};

type ContinueDeletion<TStep extends string> =
	| {
			kind: "continue";
			step: TStep;
	  }
	| {
			kind: "complete";
	  };

export type AccountDeletionAction =
	| {
			kind: "continueAccount";
			step: DeleteAccountStep;
	  }
	| {
			kind: "continueHousehold";
			householdId: Id<"households">;
			step: DeleteHouseholdStep;
	  }
	| {
			kind: "complete";
	  };

export type HouseholdDeletionAction =
	| {
			kind: "continueAccount";
			step: DeleteAccountStep;
	  }
	| {
			kind: "continueHousehold";
			householdId: Id<"households">;
			step: DeleteHouseholdStep;
	  };

function findDeletionPlanStep<TStep extends string, TScope>(
	plan: readonly DeletionPlanStep<TStep, TScope>[],
	step: TStep,
) {
	const planStep = plan.find((candidate) => candidate.step === step);
	if (!planStep) {
		throw new Error(`Unknown deletion step: ${step}`);
	}
	return planStep;
}

async function executeDeletionPlanStep<TStep extends string, TScope>(
	ctx: MutationCtx,
	plan: readonly DeletionPlanStep<TStep, TScope>[],
	step: TStep,
	scope: TScope,
): Promise<ContinueDeletion<TStep>> {
	const planStep = findDeletionPlanStep(plan, step);
	const outcome = await planStep.run(ctx, scope);
	if (outcome === "repeat") {
		return {
			kind: "continue",
			step,
		};
	}
	if (planStep.nextStep) {
		return {
			kind: "continue",
			step: planStep.nextStep,
		};
	}
	return {
		kind: "complete",
	};
}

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

export async function deleteUserPushDevicesBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("pushDevices")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (device) => {
			await ctx.db.delete(device._id);
		},
	);
}

export async function deleteUserNotificationDeliveriesBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("notificationDeliveries")
				.withIndex("by_recipientUserId", (q) => q.eq("recipientUserId", userId))
				.take(DELETE_BATCH_SIZE),
		async (delivery) => {
			await ctx.db.delete(delivery._id);
		},
	);
}

export async function deleteUserNotificationEventsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("notificationEvents")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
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

async function deleteInviteHandoffsBatchForInvite(
	ctx: MutationCtx,
	inviteId: Id<"invites">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("inviteHandoffs")
				.withIndex("by_inviteId", (q) => q.eq("inviteId", inviteId))
				.take(DELETE_BATCH_SIZE),
		async (handoff) => {
			await ctx.db.delete(handoff._id);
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

async function deleteNotificationDeliveriesForEventBatch(
	ctx: MutationCtx,
	eventId: Id<"notificationEvents">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("notificationDeliveries")
				.withIndex("by_notificationEventId", (q) =>
					q.eq("notificationEventId", eventId),
				)
				.take(DELETE_BATCH_SIZE),
		async (delivery) => {
			await ctx.db.delete(delivery._id);
		},
	);
}

export async function deleteHouseholdNotificationEventsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	const [event] = await ctx.db
		.query("notificationEvents")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(1);
	if (!event) {
		return false;
	}
	const deletedDeliveries = await deleteNotificationDeliveriesForEventBatch(
		ctx,
		event._id,
	);
	if (deletedDeliveries) {
		return true;
	}
	await ctx.db.delete(event._id);
	return true;
}

export async function deleteHouseholdInboundEmailSkipsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("inboundEmailSkips")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (skip) => {
			await ctx.db.delete(skip._id);
		},
	);
}

export async function deleteHouseholdInvitesBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	const [invite] = await ctx.db
		.query("invites")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(1);
	if (!invite) {
		return false;
	}

	const deletedHandoffs = await deleteInviteHandoffsBatchForInvite(
		ctx,
		invite._id,
	);
	if (deletedHandoffs) {
		return true;
	}

	await ctx.db.delete(invite._id);
	return true;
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

const accountCleanupPlan = [
	{
		step: "authAccounts",
		nextStep: "authSessions",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteFirstAuthAccountBatch(ctx, userId)) ? "repeat" : "advance",
	},
	{
		step: "authSessions",
		nextStep: "userPushDevices",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteFirstAuthSessionBatch(ctx, userId)) ? "repeat" : "advance",
	},
	{
		step: "userPushDevices",
		nextStep: "userNotificationDeliveries",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserPushDevicesBatch(ctx, userId)) ? "repeat" : "advance",
	},
	{
		step: "userNotificationDeliveries",
		nextStep: "userNotificationEvents",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserNotificationDeliveriesBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userNotificationEvents",
		nextStep: "userNotificationPrefs",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserNotificationEventsBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userNotificationPrefs",
		nextStep: "deleteUser",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserNotificationPrefsBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "deleteUser",
		run: async (ctx, { userId }: { userId: Id<"users"> }) => {
			await deleteUserRecord(ctx, userId);
			return "advance";
		},
	},
] as const satisfies readonly DeletionPlanStep<
	Exclude<DeleteAccountStep, "memberships">,
	{ userId: Id<"users"> }
>[];

const householdCleanupPlan = [
	{
		step: "householdNotificationEvents",
		nextStep: "householdInboundEmailSkips",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdNotificationEventsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdInboundEmailSkips",
		nextStep: "householdNotificationPrefs",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdInboundEmailSkipsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdNotificationPrefs",
		nextStep: "householdInvites",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdNotificationPrefsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdInvites",
		nextStep: "householdItemEvents",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdInvitesBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdItemEvents",
		nextStep: "householdItems",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdItemEventsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdItems",
		nextStep: "householdExtractionFlags",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdItemsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdExtractionFlags",
		nextStep: "householdPendingReviewCandidates",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdExtractionFlagsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdPendingReviewCandidates",
		nextStep: "householdPromotedCandidates",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdExtractionCandidatesBatch(
				ctx,
				householdId,
				"pendingReview",
			))
				? "repeat"
				: "advance",
	},
	{
		step: "householdPromotedCandidates",
		nextStep: "householdDismissedCandidates",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdExtractionCandidatesBatch(
				ctx,
				householdId,
				"promoted",
			))
				? "repeat"
				: "advance",
	},
	{
		step: "householdDismissedCandidates",
		nextStep: "householdExtractionRuns",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdExtractionCandidatesBatch(
				ctx,
				householdId,
				"dismissed",
			))
				? "repeat"
				: "advance",
	},
	{
		step: "householdExtractionRuns",
		nextStep: "householdMessages",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdExtractionRunsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdMessages",
		nextStep: "householdSources",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdMessagesBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdSources",
		nextStep: "householdMembers",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteFirstSourceBatch(ctx, householdId)) ? "repeat" : "advance",
	},
	{
		step: "householdMembers",
		nextStep: "householdRecord",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdMembersBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdRecord",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) => {
			await deleteHouseholdRecord(ctx, householdId);
			return "advance";
		},
	},
] as const satisfies readonly DeletionPlanStep<
	DeleteHouseholdStep,
	{ householdId: Id<"households"> }
>[];

export async function advanceAccountDeletion(
	ctx: MutationCtx,
	{
		userId,
		step,
	}: {
		userId: Id<"users">;
		step: DeleteAccountStep;
	},
): Promise<AccountDeletionAction> {
	const user = await ctx.db.get(userId);
	if (!user) {
		return {
			kind: "complete",
		};
	}

	if (step === "memberships") {
		const [membership] = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(1);
		if (!membership) {
			return {
				kind: "continueAccount",
				step: "authAccounts",
			};
		}

		const isSoleOwner = await isSoleActiveHouseholdOwner(
			ctx,
			membership.householdId,
			userId,
		);
		if (isSoleOwner) {
			return {
				kind: "continueHousehold",
				householdId: membership.householdId,
				step: "householdNotificationPrefs",
			};
		}

		await ctx.db.delete(membership._id);
		return {
			kind: "continueAccount",
			step: "memberships",
		};
	}

	const result = await executeDeletionPlanStep(ctx, accountCleanupPlan, step, {
		userId,
	});
	if (result.kind === "complete") {
		return {
			kind: "complete",
		};
	}
	return {
		kind: "continueAccount",
		step: result.step,
	};
}

export async function advanceHouseholdDeletion(
	ctx: MutationCtx,
	{
		step,
		householdId,
	}: {
		householdId: Id<"households">;
		step: DeleteHouseholdStep;
	},
): Promise<HouseholdDeletionAction> {
	const result = await executeDeletionPlanStep(
		ctx,
		householdCleanupPlan,
		step,
		{
			householdId,
		},
	);
	if (result.kind === "complete") {
		return {
			kind: "continueAccount" as const,
			step: "memberships" as const,
		};
	}
	return {
		kind: "continueHousehold" as const,
		householdId,
		step: result.step,
	};
}
