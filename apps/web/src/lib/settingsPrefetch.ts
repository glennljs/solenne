import { api } from "@convex/_generated/api";
import type { QueryClient } from "@tanstack/react-query";
import { convexQuery } from "./convexQuery";

export const prefetchSettingsQueries = async (queryClient: QueryClient) => {
	try {
		const [household] = await Promise.all([
			queryClient.ensureQueryData(
				convexQuery(api.households.getCurrentHousehold),
			),
			queryClient.prefetchQuery(convexQuery(api.users.getCurrentUser)),
		]);

		if (!household) return;

		await Promise.all([
			queryClient.prefetchQuery(
				convexQuery(api.household_members.getMembersWithUsers, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.forwarding.getCurrentHouseholdForwardingInbox, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.billing.getAccess, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.invites.listPendingInvites, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.notifications.getCurrentPreferences),
			),
			queryClient.prefetchQuery(
				convexQuery(api.email_usage.getHouseholdEmailUsage, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.image_usage.getHouseholdImageUsage, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.ai_usage.getHouseholdAiUsage, {
					householdId: household._id,
				}),
			),
		]);
	} catch {
		// Prefetching is best-effort. The settings route will surface query errors.
	}
};
