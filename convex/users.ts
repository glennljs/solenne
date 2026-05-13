import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, mutation, query } from "./_generated/server";
import {
	advanceAccountDeletion,
	advanceHouseholdDeletion,
	type DeleteAccountStep,
	type DeleteHouseholdStep,
	deleteAccountSteps,
	deleteFirstAuthAccountBatch,
	deleteHouseholdSteps,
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

const mobileOnboardingFlagValidator = v.union(
	v.literal("intro"),
	v.literal("checklist"),
	v.literal("tipApprove"),
	v.literal("tipCalendar"),
	v.literal("firstCandidateBanner"),
);

const MOBILE_ONBOARDING_FIELD_BY_FLAG = {
	intro: "mobileIntroSeenAt",
	checklist: "activationChecklistDismissedAt",
	tipApprove: "mobileTipApproveSeenAt",
	tipCalendar: "mobileTipCalendarSeenAt",
	firstCandidateBanner: "firstCandidateBannerSeenAt",
} as const;

export const setMobileOnboardingFlag = mutation({
	args: {
		flag: mobileOnboardingFlagValidator,
		seen: v.boolean(),
	},
	returns: v.null(),
	handler: async (ctx, { flag, seen }) => {
		const { userId } = await requireUser(ctx);
		const field = MOBILE_ONBOARDING_FIELD_BY_FLAG[flag];
		await ctx.db.patch(userId, { [field]: seen ? Date.now() : undefined });
		return null;
	},
});

export const resetMobileOnboarding = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		await ctx.db.patch(userId, {
			mobileIntroSeenAt: undefined,
			activationChecklistDismissedAt: undefined,
			mobileTipApproveSeenAt: undefined,
			mobileTipCalendarSeenAt: undefined,
			firstCandidateBannerSeenAt: undefined,
		});
		return null;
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
