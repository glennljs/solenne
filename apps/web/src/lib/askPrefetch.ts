import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { QueryClient } from "@tanstack/react-query";
import { convexQuery } from "./convexQuery";

export const ASK_MESSAGES_PAGE_SIZE = 50;

export const getAskMessagesFirstPageQuery = (
	threadId: Id<"assistantThreads">,
) =>
	convexQuery(api.assistant.listMessages, {
		threadId,
		paginationOpts: {
			cursor: null,
			numItems: ASK_MESSAGES_PAGE_SIZE,
		},
	});

export const getAskPendingProposalsQuery = (threadId: Id<"assistantThreads">) =>
	convexQuery(api.assistant.listPendingProposals, { threadId });

export const getAskSuggestChipsQuery = (householdId: Id<"households">) =>
	convexQuery(api.assistant.suggestChips, { householdId });

export const prefetchAskQueries = async (queryClient: QueryClient) => {
	try {
		const household = await queryClient.ensureQueryData(
			convexQuery(api.households.getCurrentHousehold),
		);
		if (!household) return;

		// Suggestion chips only need the household, so prefetch them up front (the
		// empty-state hero renders before any thread is selected).
		void queryClient.prefetchQuery(getAskSuggestChipsQuery(household._id));

		const threads = await queryClient.ensureQueryData(
			convexQuery(api.assistant.listThreads),
		);
		const thread = threads[0];
		if (!thread) return;

		await Promise.all([
			queryClient.prefetchQuery(getAskMessagesFirstPageQuery(thread._id)),
			queryClient.prefetchQuery(getAskPendingProposalsQuery(thread._id)),
		]);
	} catch {
		// Prefetching is best-effort. The Ask route will surface query errors.
	}
};
