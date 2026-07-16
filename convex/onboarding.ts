import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, type QueryCtx, query } from "./_generated/server";
import { getHouseholdBillingAccess } from "./billing";
import { FORWARDING_SOURCE_KIND } from "./forwarding";
import { requireUser } from "./lib/helpers";

const forwardingFilterStepOutcome = v.union(
	v.literal("confirmed"),
	v.literal("skipped"),
);
const gmailVerificationStatusRank = {
	link: 3,
	code: 2,
	emailOnly: 1,
} as const;

type GmailVerificationSummary = {
	messageId: string;
	receivedAt: number;
	subject?: string;
	fromAddress?: string;
	status: "link" | "code" | "emailOnly";
	confirmationUrl?: string;
	confirmationCode?: string;
} | null;

type ForwardingFilterState =
	| { applicability: "noHousehold"; suggestedName?: string }
	| { applicability: "notCreator" }
	| {
			applicability: "pending" | "completed";
			householdName: string;
			forwardingAddress?: string;
			gmailVerification: GmailVerificationSummary;
	  };

type PreviewState =
	| { state: "waiting" }
	| { state: "processing"; subject?: string }
	| { state: "ready"; candidateCount: number; messageId: Id<"messages"> }
	| { state: "noResult" }
	| { state: "failed" };

// Single source of truth for the household / creator / forwarding progression.
// Both the web-facing getForwardingFilterStepState query and the mobile
// getMobileOnboardingState query are thin wrappers around this so the two
// platforms can never disagree about where a user is in setup.
const resolveForwardingFilterState = async (
	ctx: QueryCtx,
): Promise<ForwardingFilterState> => {
	const userId = await getAuthUserId(ctx);
	if (!userId) {
		return { applicability: "noHousehold" };
	}

	const [membership] = await ctx.db
		.query("householdMembers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(1);
	if (!membership) {
		// Logged-in user with no household yet — this is the create-household
		// step. Surface the name captured at sign-in (Google/Apple) so the form
		// can prefill it without a second query. See web/mobile CreateHouseholdForm.
		const userForName = await ctx.db.get(userId);
		return { applicability: "noHousehold", suggestedName: userForName?.name };
	}

	const [user, household, source] = await Promise.all([
		ctx.db.get(userId),
		ctx.db.get(membership.householdId),
		ctx.db
			.query("sources")
			.withIndex("by_householdId_and_kind", (q) =>
				q
					.eq("householdId", membership.householdId)
					.eq("kind", FORWARDING_SOURCE_KIND),
			)
			.unique(),
	]);
	if (!user || !household) {
		return { applicability: "noHousehold" };
	}

	if (household.createdBy !== userId) {
		return { applicability: "notCreator" };
	}

	const onboardingCompleted =
		user.forwardingFilterOnboardingStatus !== undefined &&
		user.forwardingFilterOnboardingCompletedAt !== undefined &&
		user.forwardingFilterOnboardingCompletedAt >= household.createdAt;

	const gmailVerification: GmailVerificationSummary = source?.forwardingAddress
		? (
				await ctx.db
					.query("gmailForwardingVerifications")
					.withIndex("by_sourceId_and_receivedAt", (q) =>
						q.eq("sourceId", source._id),
					)
					.order("desc")
					.take(10)
			).reduce<GmailVerificationSummary>((best, verification) => {
				const currentRank = gmailVerificationStatusRank[verification.status];
				const bestRank = best ? gmailVerificationStatusRank[best.status] : -1;
				if (best && currentRank <= bestRank) {
					return best;
				}

				return {
					messageId: verification.messageId,
					receivedAt: verification.receivedAt,
					subject: verification.subject,
					fromAddress: verification.fromAddress,
					status: verification.status,
					confirmationUrl: verification.confirmationUrl,
					confirmationCode: verification.confirmationCode,
				};
			}, null)
		: null;

	return {
		applicability: onboardingCompleted ? "completed" : "pending",
		householdName: household.name,
		forwardingAddress: source?.forwardingAddress,
		gmailVerification,
	};
};

export const getForwardingFilterStepState = query({
	args: {},
	handler: async (ctx) => resolveForwardingFilterState(ctx),
});

// Mobile-only resolver that collapses the whole onboarding flow into the single
// step the app should render. The route gate and the onboarding screen both read
// this, so they always route consistently. The flows are strictly linear:
//   legacy: intro -> household -> forwarding (creators only) -> notifications -> paywall -> complete
//   v2: household -> forwarding (creators only) -> complete
// v2's cohort field is additive: older clients ignore it, and never receive an
// unknown step literal because v2 only removes steps.
// Each step advances reactively: the screen records the step, this query re-runs,
// and the next step renders. Re-entering forwarding after setup lives on its own
// /forwarding route, so it is intentionally absent here.
export const getMobileOnboardingState = query({
	args: {},
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (!userId) {
			return { step: "household" as const, suggestedName: undefined };
		}
		const user = await ctx.db.get(userId);
		if (!user) {
			return { step: "household" as const, suggestedName: undefined };
		}
		const isV2 = user.mobileOnboardingCohort === "v2";

		// 1. The intro carousel is the first thing every legacy mobile user sees.
		if (!isV2 && user.mobileIntroSeenAt === undefined) {
			return { step: "intro" as const };
		}

		// 2. Everyone needs a household before anything else works. We surface the
		//    name captured at sign-in (Google/Apple) so the create form can prefill
		//    it without a second query — see CreateHouseholdForm.
		const state: ForwardingFilterState =
			await resolveForwardingFilterState(ctx);
		if (state.applicability === "noHousehold") {
			if (isV2) {
				return {
					step: "household" as const,
					suggestedName: user.name,
					cohort: "v2" as const,
				};
			}
			return { step: "household" as const, suggestedName: user.name };
		}

		// 3. Only the household creator runs forwarding setup, and only until it
		//    is done. Joiners ("notCreator") and finished creators fall through.
		if (state.applicability === "pending") {
			if (isV2) {
				const [membership] = await ctx.db
					.query("householdMembers")
					.withIndex("by_userId", (q) => q.eq("userId", userId))
					.take(1);
				const household = membership
					? await ctx.db.get(membership.householdId)
					: null;
				let preview: PreviewState = { state: "waiting" };
				if (household?.previewExtractionMessageId !== undefined) {
					const message = await ctx.db.get(
						household.previewExtractionMessageId,
					);
					const latestRun = message
						? (
								await ctx.db
									.query("messageExtractionRuns")
									.withIndex("by_messageId", (q) =>
										q.eq("messageId", message._id),
									)
									.order("desc")
									.take(1)
							)[0]
						: undefined;
					if (message?.status === "capped") {
						// Terminal billing-blocked state with no extraction run: without
						// this branch the "no run yet" fallthrough below would show an
						// infinite "processing" spinner. Surfacing "failed" tells the
						// user to forward again (consuming another preview attempt).
						preview = { state: "failed" };
					} else if (!latestRun || latestRun.status === "running") {
						preview = { state: "processing", subject: message?.subject };
					} else if (latestRun.status === "completed") {
						preview =
							latestRun.candidateCount > 0 && message
								? {
										state: "ready",
										candidateCount: latestRun.candidateCount,
										messageId: message._id,
									}
								: { state: "noResult" };
					} else if (latestRun.status === "failed") {
						preview = { state: "failed" };
					}
				}
				return {
					step: "forwarding" as const,
					householdName: state.householdName,
					forwardingAddress: state.forwardingAddress,
					gmailVerification: state.gmailVerification,
					cohort: "v2" as const,
					preview,
				};
			}
			return {
				step: "forwarding" as const,
				householdName: state.householdName,
				forwardingAddress: state.forwardingAddress,
				gmailVerification: state.gmailVerification,
			};
		}

		// 4. Notifications run last, after a household exists, so enabling push
		//    preferences succeeds (it requires a household). The OS prompt fires
		//    here once; whether granted or skipped, mobilePushPromptedAt is set.
		if (!isV2 && user.mobilePushPromptedAt === undefined) {
			return { step: "notifications" as const };
		}

		// 5. Trial paywall — the final, *skippable*, first-run-only step. The
		//    durable guard is the mobileOnboardingCompletedAt latch: once this flow
		//    has resolved to "complete" for the user (set by the route gate via
		//    markMobileOnboardingComplete), we never re-evaluate billing here, so a
		//    later subscription lapse can't resurrect onboarding. (We can't reuse
		//    onboardingCompletedAt — that fires two steps earlier, at forwarding.)
		//
		//    Before the latch is set (a user still in the initial flow, or an
		//    existing account from before the latch shipped), we additionally gate
		//    on status === "none": only an owner whose household has *never*
		//    subscribed sees the paywall. A lapsed owner (status
		//    "expired"/"canceled") resolves to "complete" here, which lets the route
		//    gate set the latch on their next open — no backfill needed — and routes
		//    them to the in-app read-only banner + Billing Settings resubscribe flow.
		//    onboardingPaywallSeenAt is what lets a brand-new owner advance past this
		//    step when they tap "Maybe later" without yet subscribing.
		if (
			!isV2 &&
			user.mobileOnboardingCompletedAt === undefined &&
			user.onboardingPaywallSeenAt === undefined
		) {
			const [membership] = await ctx.db
				.query("householdMembers")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.take(1);
			if (membership && membership.role === "owner") {
				const access = await getHouseholdBillingAccess(
					ctx,
					membership.householdId,
				);
				if (
					access.enforced &&
					!access.entitlementActive &&
					access.status === "none"
				) {
					return {
						step: "paywall" as const,
						householdId: membership.householdId,
					};
				}
			}
		}

		// 6. Setup is finished.
		return { step: "complete" as const };
	},
});

export const completeForwardingFilterStep = mutation({
	args: {
		outcome: forwardingFilterStepOutcome,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const [membership] = await ctx.db
			.query("householdMembers")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.take(1);
		if (!membership) {
			throw new ConvexError("No household found");
		}

		const household = await ctx.db.get(membership.householdId);
		if (!household || household.createdBy !== userId) {
			throw new ConvexError(
				"Forwarding onboarding is only available to creators",
			);
		}

		const now = Date.now();
		await ctx.db.patch(userId, {
			forwardingFilterOnboardingStatus: args.outcome,
			forwardingFilterOnboardingCompletedAt: now,
			onboardingCompletedAt: now,
		});
		return null;
	},
});
