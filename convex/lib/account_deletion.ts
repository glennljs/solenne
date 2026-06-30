import { components } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const DELETE_BATCH_SIZE = 128;

export const deleteAccountSteps = [
	"memberships",
	"authAccounts",
	"authSessions",
	"userPushDevices",
	"userNotificationDeliveries",
	"userNotificationEvents",
	"userNotificationPrefs",
	"userAssistantTurns",
	"userAssistantProposals",
	"userAssistantThreads",
	"userMetaConversionEvents",
	"userBetaFeedback",
	"userBillingCustomers",
	"userBillingTrialClaims",
	"userBillingWebhookEvents",
	"deleteUser",
] as const;
export type DeleteAccountStep = (typeof deleteAccountSteps)[number];

export const deleteHouseholdSteps = [
	"householdNotificationEvents",
	"householdInboundEmailSkips",
	"householdNotificationPrefs",
	"householdAssistantTurns",
	"householdAssistantProposals",
	"householdAssistantThreads",
	"householdQuickCreateRuns",
	"householdAiUsageEvents",
	"householdAiUsageReservations",
	"householdAiUsage",
	"householdEmailUsage",
	"householdImageUsage",
	"householdBillingMetricEvents",
	"householdBillingCostEvents",
	"householdBillingMetricsSnapshots",
	"householdBillingAccess",
	"householdBillingTrialClaims",
	"householdBillingManualGrants",
	"householdInvites",
	"householdItemEvents",
	"householdItems",
	"householdExtractionFlags",
	"householdPendingReviewCandidates",
	"householdPromotedCandidates",
	"householdDismissedCandidates",
	"householdExtractionRuns",
	"householdAttachmentExtractions",
	"householdGmailForwardingVerifications",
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
	ctx: QueryCtx | MutationCtx,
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

export async function deleteUserAssistantProposalsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("assistantProposals")
				.withIndex("by_actorUserId", (q) => q.eq("actorUserId", userId))
				.take(DELETE_BATCH_SIZE),
		async (proposal) => {
			await ctx.db.delete(proposal._id);
		},
	);
}

export async function deleteUserAssistantTurnsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("assistantTurns")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (turn) => {
			await ctx.db.delete(turn._id);
		},
	);
}

export async function deleteFirstUserAssistantThreadBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	const [thread] = await ctx.db
		.query("assistantThreads")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(1);
	if (!thread) {
		return false;
	}

	// The Agent component deletes the thread's messages, streams, and the thread
	// record itself, self-scheduling continuation batches until done. Fire it
	// once and remove our local row so the next pass advances to the next thread
	// instead of restarting this thread's deletion from the first page.
	await ctx.runMutation(components.agent.threads.deleteAllForThreadIdAsync, {
		threadId: thread.componentThreadId,
	});
	await ctx.db.delete(thread._id);
	return true;
}

export async function deleteHouseholdAssistantProposalsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("assistantProposals")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (proposal) => {
			await ctx.db.delete(proposal._id);
		},
	);
}

export async function deleteHouseholdAssistantTurnsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("assistantTurns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (turn) => {
			await ctx.db.delete(turn._id);
		},
	);
}

export async function deleteFirstHouseholdAssistantThreadBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	const [thread] = await ctx.db
		.query("assistantThreads")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(1);
	if (!thread) {
		return false;
	}

	// See deleteFirstUserAssistantThreadBatch: fire the component deletion once
	// (it self-schedules to completion) and drop our local row to advance.
	await ctx.runMutation(components.agent.threads.deleteAllForThreadIdAsync, {
		threadId: thread.componentThreadId,
	});
	await ctx.db.delete(thread._id);
	return true;
}

export async function deleteHouseholdQuickCreateRunsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("quickCreateRuns")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (run) => {
			await ctx.db.delete(run._id);
		},
	);
}

export async function deleteHouseholdAiUsageEventsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("aiUsageEvents")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
		},
	);
}

export async function deleteHouseholdAiUsageReservationsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("aiUsageReservations")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (reservation) => {
			await ctx.db.delete(reservation._id);
		},
	);
}

export async function deleteHouseholdAiUsageBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("householdAiUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (usage) => {
			await ctx.db.delete(usage._id);
		},
	);
}

export async function deleteHouseholdEmailUsageBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("householdEmailUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (usage) => {
			await ctx.db.delete(usage._id);
		},
	);
}

export async function deleteHouseholdBillingMetricEventsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingMetricEvents")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
		},
	);
}

export async function deleteHouseholdBillingCostEventsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingCostEvents")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
		},
	);
}

export async function deleteHouseholdBillingMetricsSnapshotsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingMetricsSnapshots")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (snapshot) => {
			await ctx.db.delete(snapshot._id);
		},
	);
}

export async function deleteHouseholdImageUsageBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("householdImageUsage")
				.withIndex("by_householdId_and_period", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (usage) => {
			await ctx.db.delete(usage._id);
		},
	);
}

export async function deleteHouseholdAttachmentExtractionsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("messageAttachmentExtractions")
				.withIndex("by_householdId_and_status", (q) =>
					q.eq("householdId", householdId),
				)
				.take(DELETE_BATCH_SIZE),
		async (extraction) => {
			await ctx.db.delete(extraction._id);
		},
	);
}

export async function deleteHouseholdGmailForwardingVerificationsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("gmailForwardingVerifications")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (verification) => {
			await ctx.db.delete(verification._id);
		},
	);
}

export async function deleteUserMetaConversionEventsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("metaConversionEvents")
				.withIndex("by_userId_and_eventName", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
		},
	);
}

export async function deleteUserBetaFeedbackBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("betaFeedback")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (feedback) => {
			await ctx.db.delete(feedback._id);
		},
	);
}

export async function deleteHouseholdBillingAccessBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("householdBillingAccess")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (access) => {
			await ctx.db.delete(access._id);
		},
	);
}

// Removing the household's trial claims here is what lets an owner who deletes
// their only household start fresh later: a lingering started/converted claim
// (matched by owner/app-user id) would otherwise block both re-trialing and
// re-subscribing. Store-level intro eligibility still prevents a second free
// trial on the same payment account, so this is safe.
export async function deleteHouseholdBillingTrialClaimsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingTrialClaims")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (claim) => {
			await ctx.db.delete(claim._id);
		},
	);
}

export async function deleteHouseholdBillingManualGrantsBatch(
	ctx: MutationCtx,
	householdId: Id<"households">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingManualGrants")
				.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
				.take(DELETE_BATCH_SIZE),
		async (grant) => {
			await ctx.db.delete(grant._id);
		},
	);
}

export async function deleteUserBillingCustomersBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingCustomers")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(DELETE_BATCH_SIZE),
		async (customer) => {
			await ctx.db.delete(customer._id);
		},
	);
}

export async function deleteUserBillingTrialClaimsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingTrialClaims")
				.withIndex("by_ownerUserId", (q) => q.eq("ownerUserId", userId))
				.take(DELETE_BATCH_SIZE),
		async (claim) => {
			await ctx.db.delete(claim._id);
		},
	);
}

// The RevenueCat app user id mirrors users._id, so the webhook idempotency log
// is purged for the departing user too.
export async function deleteUserBillingWebhookEventsBatch(
	ctx: MutationCtx,
	userId: Id<"users">,
) {
	return await deleteSingleBatch(
		() =>
			ctx.db
				.query("billingWebhookEvents")
				.withIndex("by_appUserId", (q) => q.eq("appUserId", userId))
				.take(DELETE_BATCH_SIZE),
		async (event) => {
			await ctx.db.delete(event._id);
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
		nextStep: "userAssistantTurns",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserNotificationPrefsBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userAssistantTurns",
		nextStep: "userAssistantProposals",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserAssistantTurnsBatch(ctx, userId)) ? "repeat" : "advance",
	},
	{
		step: "userAssistantProposals",
		nextStep: "userAssistantThreads",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserAssistantProposalsBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userAssistantThreads",
		nextStep: "userMetaConversionEvents",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteFirstUserAssistantThreadBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userMetaConversionEvents",
		nextStep: "userBetaFeedback",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserMetaConversionEventsBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userBetaFeedback",
		nextStep: "userBillingCustomers",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserBetaFeedbackBatch(ctx, userId)) ? "repeat" : "advance",
	},
	{
		step: "userBillingCustomers",
		nextStep: "userBillingTrialClaims",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserBillingCustomersBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userBillingTrialClaims",
		nextStep: "userBillingWebhookEvents",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserBillingTrialClaimsBatch(ctx, userId))
				? "repeat"
				: "advance",
	},
	{
		step: "userBillingWebhookEvents",
		nextStep: "deleteUser",
		run: async (ctx, { userId }: { userId: Id<"users"> }) =>
			(await deleteUserBillingWebhookEventsBatch(ctx, userId))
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
		nextStep: "householdAssistantTurns",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdNotificationPrefsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAssistantTurns",
		nextStep: "householdAssistantProposals",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdAssistantTurnsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAssistantProposals",
		nextStep: "householdAssistantThreads",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdAssistantProposalsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAssistantThreads",
		nextStep: "householdQuickCreateRuns",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteFirstHouseholdAssistantThreadBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdQuickCreateRuns",
		nextStep: "householdAiUsageEvents",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdQuickCreateRunsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAiUsageEvents",
		nextStep: "householdAiUsageReservations",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdAiUsageEventsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAiUsageReservations",
		nextStep: "householdAiUsage",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdAiUsageReservationsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAiUsage",
		nextStep: "householdEmailUsage",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdAiUsageBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdEmailUsage",
		nextStep: "householdImageUsage",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdEmailUsageBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdImageUsage",
		nextStep: "householdBillingMetricEvents",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdImageUsageBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdBillingMetricEvents",
		nextStep: "householdBillingCostEvents",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdBillingMetricEventsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdBillingCostEvents",
		nextStep: "householdBillingMetricsSnapshots",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdBillingCostEventsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdBillingMetricsSnapshots",
		nextStep: "householdBillingAccess",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdBillingMetricsSnapshotsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdBillingAccess",
		nextStep: "householdBillingTrialClaims",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdBillingAccessBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdBillingTrialClaims",
		nextStep: "householdBillingManualGrants",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdBillingTrialClaimsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdBillingManualGrants",
		nextStep: "householdInvites",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdBillingManualGrantsBatch(ctx, householdId))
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
		nextStep: "householdAttachmentExtractions",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdExtractionRunsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdAttachmentExtractions",
		nextStep: "householdGmailForwardingVerifications",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdAttachmentExtractionsBatch(ctx, householdId))
				? "repeat"
				: "advance",
	},
	{
		step: "householdGmailForwardingVerifications",
		nextStep: "householdMessages",
		run: async (ctx, { householdId }: { householdId: Id<"households"> }) =>
			(await deleteHouseholdGmailForwardingVerificationsBatch(ctx, householdId))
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
				// Start at the FIRST household step. Entering later would skip
				// householdNotificationEvents + householdInboundEmailSkips, and the
				// latter has no user-scoped fallback (it is household-only), so those
				// rows would leak on every sole-owner account deletion.
				step: "householdNotificationEvents",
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
