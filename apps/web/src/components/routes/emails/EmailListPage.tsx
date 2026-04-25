import { api } from "@convex/_generated/api";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import { usePaginatedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Mail } from "lucide-react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import {
	EMAIL_LIST_PAGE_SIZE,
	getEmailListFirstPageQuery,
} from "@/lib/emailListPrefetch";
import { LoadingScreen } from "../../LoadingScreen";
import { EmailListRow } from "./EmailListRow";

type EmailListFirstPage = FunctionReturnType<
	typeof api.ingestion.listMessagesByHousehold
>;

export const EmailListPage = () => {
	const queryClient = useQueryClient();
	const household = useQuery(api.households.getCurrentHousehold);

	const pagination = usePaginatedQuery(
		api.ingestion.listMessagesByHousehold,
		household ? { householdId: household._id } : "skip",
		{ initialNumItems: EMAIL_LIST_PAGE_SIZE },
	);

	if (household === undefined) {
		return <LoadingScreen />;
	}

	if (household === null) {
		return (
			<Navigate
				to="/onboarding"
				search={{
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				}}
				replace
			/>
		);
	}

	const { results, status, loadMore } = pagination;
	const isLoadingInitial = status === "LoadingFirstPage";
	const preloadedFirstPage = household
		? queryClient.getQueryData<EmailListFirstPage>(
				getEmailListFirstPageQuery(household._id).queryKey,
			)
		: undefined;
	const visibleResults =
		isLoadingInitial && preloadedFirstPage ? preloadedFirstPage.page : results;
	const isLoadingList = isLoadingInitial && !preloadedFirstPage;
	const isEmpty = !isLoadingList && visibleResults.length === 0;

	return (
		<div className="mx-auto w-full max-w-4xl space-y-4 pb-24 lg:pb-0">
			<header className="flex items-center gap-2">
				<Mail className="h-5 w-5 text-espresso-75" />
				<h1 className="m-0 font-display text-lg font-medium text-espresso">
					Ingested emails
				</h1>
			</header>

			{isLoadingList ? (
				<div className="rounded-xl border border-oat bg-surface px-5 py-8 text-center text-sm text-espresso-50">
					Loading…
				</div>
			) : isEmpty ? (
				<div className="rounded-xl border border-dashed border-stone/60 px-5 py-8 text-center">
					<p className="m-0 text-sm text-espresso-50">
						No emails have been ingested yet.
					</p>
				</div>
			) : (
				<div className="overflow-hidden divide-y divide-oat rounded-xl border border-oat bg-surface">
					{visibleResults.map((message) => (
						<EmailListRow key={message._id} message={message} />
					))}
				</div>
			)}

			{status === "CanLoadMore" ? (
				<div className="flex justify-center">
					<button
						type="button"
						onClick={() => loadMore(EMAIL_LIST_PAGE_SIZE)}
						className="rounded-lg border border-oat bg-surface px-4 py-2 text-sm font-medium text-espresso-75 transition-colors hover:bg-oat-light hover:text-espresso"
					>
						Load more
					</button>
				</div>
			) : status === "LoadingMore" ? (
				<div className="text-center text-sm text-espresso-50">Loading…</div>
			) : null}
		</div>
	);
};
