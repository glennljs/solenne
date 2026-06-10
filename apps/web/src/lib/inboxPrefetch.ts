import { api } from "@convex/_generated/api";
import type { QueryClient } from "@tanstack/react-query";
import { convexQuery } from "./convexQuery";

export const prefetchInboxQueries = async (queryClient: QueryClient) => {
	try {
		const household = await queryClient.ensureQueryData(
			convexQuery(api.households.getCurrentHousehold),
		);

		if (!household) return;

		await Promise.all([
			queryClient.prefetchQuery(
				convexQuery(api.household_members.getMembersWithUsers, {
					householdId: household._id,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.ingestion.listCandidatesByHousehold, {
					householdId: household._id,
					limit: 100,
				}),
			),
			queryClient.prefetchQuery(
				convexQuery(api.items.listByHousehold, {
					householdId: household._id,
					limit: 100,
					includeOpenItems: true,
				}),
			),
		]);
	} catch {
		// Prefetching is best-effort. The inbox route will surface query errors.
	}
};
