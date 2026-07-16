import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "./_generated/server";
import {
	advanceAccountDeletion,
	advanceHouseholdDeletion,
	type DeleteAccountStep,
	type DeleteHouseholdStep,
	deleteAccountSteps,
	deleteFirstAuthAccountBatch,
	deleteHouseholdSteps,
	isSoleActiveHouseholdOwner,
} from "./lib/account_deletion";
import { requireUser } from "./lib/helpers";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";

function createStepValidator<
	const TSteps extends readonly [string, string, ...string[]],
>(steps: TSteps) {
	return v.union(
		...(steps.map((step) => v.literal(step)) as [
			ReturnType<typeof v.literal>,
			ReturnType<typeof v.literal>,
			...ReturnType<typeof v.literal>[],
		]),
	);
}

const deleteAccountStepValidator = createStepValidator(deleteAccountSteps);
const deleteHouseholdStepValidator = createStepValidator(deleteHouseholdSteps);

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

const ACTIVE_PROVIDER_BILLING_STATUSES = new Set([
	"active",
	"in_grace",
	"trialing",
]);

const accountDeletionBillingContextValidator = v.object({
	householdId: v.id("households"),
	managedVia: v.optional(v.union(v.literal("app_store"), v.literal("web"))),
	currentPeriodEnd: v.optional(v.number()),
	willRenew: v.optional(v.boolean()),
	stripeCustomerId: v.optional(v.string()),
	ownerEmail: v.optional(v.string()),
});

async function getAccountDeletionBillingContexts(
	ctx: QueryCtx | MutationCtx,
	userId: Id<"users">,
) {
	const user = await ctx.db.get(userId);
	const memberships = await ctx.db
		.query("householdMembers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(20);
	const contexts = [];
	const visitedHouseholds = new Set<string>();
	for (const membership of memberships) {
		if (
			membership.status !== "active" ||
			visitedHouseholds.has(membership.householdId)
		) {
			continue;
		}
		visitedHouseholds.add(membership.householdId);
		if (
			!(await isSoleActiveHouseholdOwner(ctx, membership.householdId, userId))
		) {
			continue;
		}
		const access = await ctx.db
			.query("householdBillingAccess")
			.withIndex("by_householdId", (q) =>
				q.eq("householdId", membership.householdId),
			)
			.unique();
		if (
			!access ||
			access.source !== "revenuecat" ||
			(!access.entitlementActive &&
				!ACTIVE_PROVIDER_BILLING_STATUSES.has(access.status))
		) {
			continue;
		}
		contexts.push({
			householdId: membership.householdId,
			managedVia:
				access.managedVia ??
				(access.stripeCustomerId !== undefined ? "web" : undefined),
			currentPeriodEnd: access.currentPeriodEnd,
			willRenew: access.willRenew,
			stripeCustomerId: access.stripeCustomerId,
			ownerEmail: user?.email,
		});
	}
	return contexts;
}

async function beginAccountDeletion(ctx: MutationCtx, userId: Id<"users">) {
	const user = await ctx.db.get(userId);
	if (!user) return;
	await ctx.db.patch(userId, {
		accountDeletionRequestedAt: undefined,
		accountDeletionScheduledAt: undefined,
	});
	while (await deleteFirstAuthAccountBatch(ctx, userId)) {
		// Delete password identities before returning so the same email
		// cannot reattach to this user while the scheduled cleanup continues.
	}
	await scheduleDeleteAccount(ctx, userId, "memberships");
}

export const getCurrentUser = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) return null;
		return await ctx.db.get(userId);
	},
});

export const completeProductTour = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, { productTourCompletedAt: Date.now() });
		return null;
	},
});

export const skipProductTour = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, { productTourSkippedAt: Date.now() });
		return null;
	},
});

export const resetProductTour = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, {
			productTourCompletedAt: undefined,
			productTourSkippedAt: undefined,
		});
		return null;
	},
});

export const markFirstCandidateBannerSeen = mutation({
	args: {},
	returns: v.boolean(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (!user || user.firstCandidateBannerSeenAt !== undefined) return false;
		await ctx.db.patch(userId, { firstCandidateBannerSeenAt: Date.now() });
		return true;
	},
});

// Records a mobile email-extraction approval for the signed-in user and reports
// whether the native review prompt should fire now. We use `>= 2` (not `=== 2`)
// so that if requestReview() throws or the OS is unavailable on the second
// approval, a later approval still gets the chance — the requestedAt latch in
// markMobileRatingPromptRequested guarantees it only ever fires once.
export const recordMobileEmailApproval = mutation({
	args: {},
	returns: v.object({ shouldRequestReview: v.boolean() }),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (!user) return { shouldRequestReview: false };
		const nextCount = (user.mobileEmailExtractionApprovalCount ?? 0) + 1;
		await ctx.db.patch(userId, {
			mobileEmailExtractionApprovalCount: nextCount,
		});
		const shouldRequestReview =
			nextCount >= 2 && user.mobileRatingPromptRequestedAt === undefined;
		return { shouldRequestReview };
	},
});

export const markMobileRatingPromptRequested = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (user && user.mobileRatingPromptRequestedAt === undefined) {
			await ctx.db.patch(userId, {
				mobileRatingPromptRequestedAt: Date.now(),
			});
		}
		return null;
	},
});

export const markMobileIntroSeen = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (user && user.mobileIntroSeenAt === undefined) {
			await ctx.db.patch(userId, { mobileIntroSeenAt: Date.now() });
		}
		return null;
	},
});

// The client calls this on onboarding mount; only brand-new users latch into v2.
export const enrollMobileOnboardingV2 = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (
			!user ||
			user.mobileOnboardingCohort !== undefined ||
			user.mobileIntroSeenAt !== undefined ||
			user.mobileOnboardingCompletedAt !== undefined
		) {
			return null;
		}
		const [membership] = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(1);
		if (membership) return null;
		await ctx.db.patch(userId, { mobileOnboardingCohort: "v2" });
		return null;
	},
});

export const markOnboardingPaywallSeen = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (user && user.onboardingPaywallSeenAt === undefined) {
			await ctx.db.patch(userId, { onboardingPaywallSeenAt: Date.now() });
		}
		return null;
	},
});

// Latch the mobile onboarding flow as finished the first time it resolves to
// "complete" (fired by the route gate). Idempotent and one-way — see
// getMobileOnboardingState, where the latch short-circuits the paywall step so a
// later billing lapse can never re-trigger onboarding. Note this is distinct from
// onboardingCompletedAt (set earlier, at the forwarding step).
export const markMobileOnboardingComplete = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (user && user.mobileOnboardingCompletedAt === undefined) {
			await ctx.db.patch(userId, { mobileOnboardingCompletedAt: Date.now() });
		}
		return null;
	},
});

export const dismissActivationChecklist = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, { activationChecklistDismissedAt: Date.now() });
		return null;
	},
});

const mobileTipValidator = v.union(v.literal("approve"), v.literal("calendar"));

export const markMobileTipSeen = mutation({
	args: { tip: mobileTipValidator },
	returns: v.boolean(),
	handler: async (ctx, { tip }) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (!user) return false;
		const field =
			tip === "approve" ? "mobileTipApproveSeenAt" : "mobileTipCalendarSeenAt";
		if (user[field] !== undefined) return false;
		await ctx.db.patch(userId, { [field]: Date.now() });
		return true;
	},
});

export const updateProfile = mutation({
	args: {
		name: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const patch: Record<string, string> = {};
		if (args.name !== undefined) patch.name = args.name.trim();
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
		const billingContexts = await getAccountDeletionBillingContexts(
			ctx,
			userId,
		);
		if (billingContexts.length > 0) {
			throw new ConvexError(
				"An active subscription must be handled before this account can be deleted. Update Solenne and try again.",
			);
		}
		await beginAccountDeletion(ctx, userId);
		return null;
	},
});

export const getAccountDeletionContext = internalQuery({
	args: {},
	returns: v.object({
		userId: v.id("users"),
		billingContexts: v.array(accountDeletionBillingContextValidator),
	}),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		return {
			userId,
			billingContexts: await getAccountDeletionBillingContexts(ctx, userId),
		};
	},
});

export const beginAccountDeletionFromPreflight = internalMutation({
	args: { userId: v.id("users") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await beginAccountDeletion(ctx, args.userId);
		return null;
	},
});

export const scheduleAccountDeletionFromPreflight = internalMutation({
	args: {
		userId: v.id("users"),
		deletionAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const user = await ctx.db.get(args.userId);
		if (!user) return null;
		await ctx.db.patch(args.userId, {
			accountDeletionRequestedAt: Date.now(),
			accountDeletionScheduledAt: args.deletionAt,
		});
		await ctx.scheduler.runAt(
			args.deletionAt + 5 * 60 * 1000,
			internal.users.finalizeScheduledAccountDeletion,
			{
				userId: args.userId,
				deletionAt: args.deletionAt,
			},
		);
		return null;
	},
});

export const cancelScheduledAccountDeletion = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, {
			accountDeletionRequestedAt: undefined,
			accountDeletionScheduledAt: undefined,
		});
		return null;
	},
});

export const finalizeScheduledAccountDeletion = internalMutation({
	args: {
		userId: v.id("users"),
		deletionAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const user = await ctx.db.get(args.userId);
		if (!user || user.accountDeletionScheduledAt !== args.deletionAt) {
			return null;
		}

		const billingContexts = await getAccountDeletionBillingContexts(
			ctx,
			args.userId,
		);
		if (
			billingContexts.some(
				(context) =>
					context.managedVia !== "web" || context.willRenew !== false,
			)
		) {
			await ctx.db.patch(args.userId, {
				accountDeletionRequestedAt: undefined,
				accountDeletionScheduledAt: undefined,
			});
			return null;
		}

		const laterPeriodEnd = Math.max(
			0,
			...billingContexts.map((context) => context.currentPeriodEnd ?? 0),
		);
		if (laterPeriodEnd > Date.now()) {
			await ctx.db.patch(args.userId, {
				accountDeletionScheduledAt: laterPeriodEnd,
			});
			await ctx.scheduler.runAt(
				laterPeriodEnd + 5 * 60 * 1000,
				internal.users.finalizeScheduledAccountDeletion,
				{ userId: args.userId, deletionAt: laterPeriodEnd },
			);
			return null;
		}

		await beginAccountDeletion(ctx, args.userId);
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
		const action = await advanceAccountDeletion(ctx, {
			userId: args.userId,
			step: args.step as DeleteAccountStep,
		});
		if (action.kind === "continueAccount") {
			await scheduleDeleteAccount(ctx, args.userId, action.step);
			return null;
		}
		if (action.kind === "continueHousehold") {
			await scheduleDeleteHousehold(
				ctx,
				args.userId,
				action.householdId,
				action.step,
			);
		}
		return null;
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
		const action = await advanceHouseholdDeletion(ctx, {
			householdId: args.householdId,
			step: args.step as DeleteHouseholdStep,
		});
		if (action.kind === "continueHousehold") {
			await scheduleDeleteHousehold(
				ctx,
				args.userId,
				action.householdId,
				action.step,
			);
			return null;
		}
		await scheduleDeleteAccount(ctx, args.userId, action.step);
		return null;
	},
});
