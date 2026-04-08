import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import {
	deleteFirstAuthAccountBatch,
	deleteFirstAuthSessionBatch,
	deleteFirstSourceBatch,
	deleteHouseholdExtractionCandidatesBatch,
	deleteHouseholdExtractionFlagsBatch,
	deleteHouseholdExtractionRunsBatch,
	deleteHouseholdInvitesBatch,
	deleteHouseholdItemEventsBatch,
	deleteHouseholdItemsBatch,
	deleteHouseholdMembersBatch,
	deleteHouseholdMessagesBatch,
	deleteHouseholdNotificationPrefsBatch,
	deleteHouseholdOauthStatesBatch,
	deleteHouseholdRecord,
	deleteUserNotificationPrefsBatch,
	deleteUserOauthStatesBatch,
	deleteUserRecord,
	isSoleActiveHouseholdOwner,
} from "./lib/account_deletion";
import { requireUser } from "./lib/helpers";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";

const deleteAccountStepValidator = v.union(
	v.literal("memberships"),
	v.literal("authAccounts"),
	v.literal("authSessions"),
	v.literal("userNotificationPrefs"),
	v.literal("userOauthStates"),
	v.literal("deleteUser"),
);
type DeleteAccountStep =
	| "memberships"
	| "authAccounts"
	| "authSessions"
	| "userNotificationPrefs"
	| "userOauthStates"
	| "deleteUser";

const deleteHouseholdStepValidator = v.union(
	v.literal("householdOauthStates"),
	v.literal("householdNotificationPrefs"),
	v.literal("householdInvites"),
	v.literal("householdItemEvents"),
	v.literal("householdItems"),
	v.literal("householdExtractionFlags"),
	v.literal("householdPendingReviewCandidates"),
	v.literal("householdPromotedCandidates"),
	v.literal("householdDismissedCandidates"),
	v.literal("householdExtractionRuns"),
	v.literal("householdMessages"),
	v.literal("householdSources"),
	v.literal("householdMembers"),
	v.literal("householdRecord"),
);
type DeleteHouseholdStep =
	| "householdOauthStates"
	| "householdNotificationPrefs"
	| "householdInvites"
	| "householdItemEvents"
	| "householdItems"
	| "householdExtractionFlags"
	| "householdPendingReviewCandidates"
	| "householdPromotedCandidates"
	| "householdDismissedCandidates"
	| "householdExtractionRuns"
	| "householdMessages"
	| "householdSources"
	| "householdMembers"
	| "householdRecord";

async function scheduleDeleteAccount(
	ctx: MutationCtx,
	userId: Id<"users">,
	step: DeleteAccountStep,
) {
	await ctx.scheduler.runAfter(0, internal.users.continueDeleteAccount, {
		userId,
		step,
	});
}

async function scheduleDeleteHousehold(
	ctx: MutationCtx,
	userId: Id<"users">,
	householdId: Id<"households">,
	step: DeleteHouseholdStep,
) {
	await ctx.scheduler.runAfter(0, internal.users.continueDeleteHousehold, {
		userId,
		householdId,
		step,
	});
}

export const getCurrentUser = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return null;
		return await ctx.db.get(userId);
	},
});

export const updateProfile = mutation({
	args: {
		name: v.optional(v.string()),
		timezone: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const patch: Record<string, string> = {};
		if (args.name !== undefined) patch.name = args.name.trim();
		if (args.timezone !== undefined) patch.timezone = args.timezone;
		if (Object.keys(patch).length > 0) {
			await ctx.db.patch(userId, patch);
			await syncHouseholdMemberProfilesForUser(ctx, userId);
		}
	},
});

export const deleteAccount = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		while (await deleteFirstAuthAccountBatch(ctx, userId)) {
			// Delete password identities before returning so the same email
			// cannot reattach to this user while the scheduled cleanup continues.
		}
		await scheduleDeleteAccount(ctx, userId, "memberships");
		return null;
	},
});

export const continueDeleteAccount = internalMutation({
	args: {
		userId: v.id("users"),
		step: deleteAccountStepValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const user = await ctx.db.get(args.userId);
		if (!user) {
			return null;
		}

		let step = args.step;
		while (true) {
			switch (step) {
				case "memberships": {
					const [membership] = await ctx.db
						.query("householdMembers")
						.withIndex("by_userId", (q) => q.eq("userId", args.userId))
						.take(1);
					if (!membership) {
						step = "authAccounts";
						continue;
					}

					const isSoleOwner = await isSoleActiveHouseholdOwner(
						ctx,
						membership.householdId,
						args.userId,
					);
					if (isSoleOwner) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							membership.householdId,
							"householdOauthStates",
						);
						return null;
					}

					await ctx.db.delete(membership._id);
					await scheduleDeleteAccount(ctx, args.userId, "memberships");
					return null;
				}
				case "authAccounts": {
					const deletedBatch = await deleteFirstAuthAccountBatch(
						ctx,
						args.userId,
					);
					if (deletedBatch) {
						await scheduleDeleteAccount(ctx, args.userId, "authAccounts");
						return null;
					}

					step = "authSessions";
					continue;
				}
				case "authSessions": {
					const deletedBatch = await deleteFirstAuthSessionBatch(
						ctx,
						args.userId,
					);
					if (deletedBatch) {
						await scheduleDeleteAccount(ctx, args.userId, "authSessions");
						return null;
					}

					step = "userNotificationPrefs";
					continue;
				}
				case "userNotificationPrefs": {
					const deletedBatch = await deleteUserNotificationPrefsBatch(
						ctx,
						args.userId,
					);
					if (deletedBatch) {
						await scheduleDeleteAccount(
							ctx,
							args.userId,
							"userNotificationPrefs",
						);
						return null;
					}

					step = "userOauthStates";
					continue;
				}
				case "userOauthStates": {
					const deletedBatch = await deleteUserOauthStatesBatch(
						ctx,
						args.userId,
					);
					if (deletedBatch) {
						await scheduleDeleteAccount(ctx, args.userId, "userOauthStates");
						return null;
					}

					step = "deleteUser";
					continue;
				}
				case "deleteUser": {
					await deleteUserRecord(ctx, args.userId);
					return null;
				}
			}
		}
	},
});

export const continueDeleteHousehold = internalMutation({
	args: {
		userId: v.id("users"),
		householdId: v.id("households"),
		step: deleteHouseholdStepValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		let step = args.step;
		while (true) {
			switch (step) {
				case "householdOauthStates": {
					const deletedBatch = await deleteHouseholdOauthStatesBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdOauthStates",
						);
						return null;
					}

					step = "householdNotificationPrefs";
					continue;
				}
				case "householdNotificationPrefs": {
					const deletedBatch = await deleteHouseholdNotificationPrefsBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdNotificationPrefs",
						);
						return null;
					}

					step = "householdInvites";
					continue;
				}
				case "householdInvites": {
					const deletedBatch = await deleteHouseholdInvitesBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdInvites",
						);
						return null;
					}

					step = "householdItemEvents";
					continue;
				}
				case "householdItemEvents": {
					const deletedBatch = await deleteHouseholdItemEventsBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdItemEvents",
						);
						return null;
					}

					step = "householdItems";
					continue;
				}
				case "householdItems": {
					const deletedBatch = await deleteHouseholdItemsBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdItems",
						);
						return null;
					}

					step = "householdExtractionFlags";
					continue;
				}
				case "householdExtractionFlags": {
					const deletedBatch = await deleteHouseholdExtractionFlagsBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdExtractionFlags",
						);
						return null;
					}

					step = "householdPendingReviewCandidates";
					continue;
				}
				case "householdPendingReviewCandidates": {
					const deletedBatch = await deleteHouseholdExtractionCandidatesBatch(
						ctx,
						args.householdId,
						"pendingReview",
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdPendingReviewCandidates",
						);
						return null;
					}

					step = "householdPromotedCandidates";
					continue;
				}
				case "householdPromotedCandidates": {
					const deletedBatch = await deleteHouseholdExtractionCandidatesBatch(
						ctx,
						args.householdId,
						"promoted",
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdPromotedCandidates",
						);
						return null;
					}

					step = "householdDismissedCandidates";
					continue;
				}
				case "householdDismissedCandidates": {
					const deletedBatch = await deleteHouseholdExtractionCandidatesBatch(
						ctx,
						args.householdId,
						"dismissed",
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdDismissedCandidates",
						);
						return null;
					}

					step = "householdExtractionRuns";
					continue;
				}
				case "householdExtractionRuns": {
					const deletedBatch = await deleteHouseholdExtractionRunsBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdExtractionRuns",
						);
						return null;
					}

					step = "householdMessages";
					continue;
				}
				case "householdMessages": {
					const deletedBatch = await deleteHouseholdMessagesBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdMessages",
						);
						return null;
					}

					step = "householdSources";
					continue;
				}
				case "householdSources": {
					const deletedBatch = await deleteFirstSourceBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdSources",
						);
						return null;
					}

					step = "householdMembers";
					continue;
				}
				case "householdMembers": {
					const deletedBatch = await deleteHouseholdMembersBatch(
						ctx,
						args.householdId,
					);
					if (deletedBatch) {
						await scheduleDeleteHousehold(
							ctx,
							args.userId,
							args.householdId,
							"householdMembers",
						);
						return null;
					}

					step = "householdRecord";
					continue;
				}
				case "householdRecord": {
					await deleteHouseholdRecord(ctx, args.householdId);
					await scheduleDeleteAccount(ctx, args.userId, "memberships");
					return null;
				}
			}
		}
	},
});
