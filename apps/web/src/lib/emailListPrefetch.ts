import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { QueryClient } from "@tanstack/react-query";
import { convexQuery } from "./convexQuery";

export const EMAIL_LIST_PAGE_SIZE = 25;

export const getEmailListFirstPageQuery = (householdId: Id<"households">) =>
	convexQuery(api.ingestion.listMessagesByHousehold, {
		householdId,
		paginationOpts: {
			cursor: null,
			numItems: EMAIL_LIST_PAGE_SIZE,
		},
	});

export const prefetchEmailListQueries = async (queryClient: QueryClient) => {
	try {
		const household = await queryClient.ensureQueryData(
			convexQuery(api.households.getCurrentHousehold),
		);

		if (!household) return;

		await queryClient.prefetchQuery(getEmailListFirstPageQuery(household._id));
	} catch {
		// Prefetching is best-effort. The emails route will surface query errors.
	}
};
